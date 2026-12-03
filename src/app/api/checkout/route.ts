import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ItemType, ProductKind, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getSessionUser,
  hashPassword,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        itemType: z.nativeEnum(ItemType),
        slug: z.string().min(1),
        licenseTier: z.enum(["Solo", "Team"]).optional().default("Solo"),
      })
    )
    .min(1, "Your checkout cart is empty"),
  addonPack: z.boolean().optional().default(false),
  customerName: z.string().trim().min(2, "Full name is required"),
  customerEmail: z.string().trim().email("Valid email address is required"),
  cardLast4: z.string().optional().default("4242"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout details" },
        { status: 400 }
      );
    }

    const { items, addonPack, customerName, customerEmail, cardLast4 } = parsed.data;
    const normalizedEmail = customerEmail.toLowerCase();

    // Resolve user: use logged-in user if present, otherwise find or create learner account for prototype checkout
    let sessionUser = await getSessionUser();
    let userId = sessionUser?.id;

    if (!userId) {
      let existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!existing) {
        existing = await prisma.user.create({
          data: {
            email: normalizedEmail,
            name: customerName,
            passwordHash: await hashPassword("Skill365!2026"),
            role: UserRole.LEARNER,
            title: "Skill 365 Learner",
          },
        });
      }
      userId = existing.id;
      const token = await signSessionToken(
        { sub: existing.id, email: existing.email, role: existing.role },
        true
      );
      await setSessionCookie(token, true);
      sessionUser = {
        id: existing.id,
        email: existing.email,
        name: existing.name,
        role: existing.role,
        title: existing.title,
        avatarUrl: existing.avatarUrl,
        studyStreak: existing.studyStreak,
        isActive: existing.isActive,
      };
    }

    // Resolve prices & validate items server-side
    const resolvedOrderItems: Array<{
      itemType: ItemType;
      itemSlug: string;
      title: string;
      licenseTier?: string;
      priceCents: number;
    }> = [];

    const coursesToUnlock = new Set<string>();
    const productsToUnlock = new Map<string, string>();
    const webinarsToUnlock = new Set<string>();

    for (const item of items) {
      if (item.itemType === ItemType.COURSE) {
        const course = await prisma.course.findUnique({ where: { slug: item.slug } });
        if (!course) {
          return NextResponse.json({ error: `Course not found: ${item.slug}` }, { status: 404 });
        }
        resolvedOrderItems.push({
          itemType: ItemType.COURSE,
          itemSlug: course.slug,
          title: course.title,
          priceCents: course.priceCents,
        });
        coursesToUnlock.add(course.id);
      } else if (item.itemType === ItemType.PRODUCT) {
        const product = await prisma.product.findUnique({ where: { slug: item.slug } });
        if (!product) {
          return NextResponse.json({ error: `Product not found: ${item.slug}` }, { status: 404 });
        }
        const priceCents =
          item.licenseTier === "Team" && product.teamPriceCents
            ? product.teamPriceCents
            : product.priceCents;

        resolvedOrderItems.push({
          itemType: ItemType.PRODUCT,
          itemSlug: product.slug,
          title: product.title,
          licenseTier: item.licenseTier,
          priceCents,
        });
        productsToUnlock.set(product.id, item.licenseTier);

        if (product.kind === ProductKind.BUNDLE) {
          const bundledSlugs = safeJsonParse<string[]>(product.bundleItemSlugs, []);
          for (const slug of bundledSlugs) {
            const bundledCourse = await prisma.course.findUnique({ where: { slug } });
            if (bundledCourse) coursesToUnlock.add(bundledCourse.id);
            const bundledProduct = await prisma.product.findUnique({ where: { slug } });
            if (bundledProduct) productsToUnlock.set(bundledProduct.id, item.licenseTier);
          }
        }
      } else if (item.itemType === ItemType.WEBINAR) {
        const webinar = await prisma.webinar.findUnique({ where: { slug: item.slug } });
        if (!webinar) {
          return NextResponse.json({ error: `Webinar not found: ${item.slug}` }, { status: 404 });
        }
        resolvedOrderItems.push({
          itemType: ItemType.WEBINAR,
          itemSlug: webinar.slug,
          title: webinar.title,
          priceCents: webinar.priceCents,
        });
        webinarsToUnlock.add(webinar.id);
      }
    }

    if (addonPack) {
      resolvedOrderItems.push({
        itemType: ItemType.PRODUCT,
        itemSlug: "prompt-and-template-addon-pack",
        title: "Prompt & Template Checkout Add-On Pack",
        licenseTier: "Solo",
        priceCents: 3900,
      });
      const addonProducts = await prisma.product.findMany({
        where: {
          slug: { in: ["notion-creator-course-os", "executive-ai-prompt-library"] },
        },
      });
      for (const p of addonProducts) {
        productsToUnlock.set(p.id, "Solo");
      }
    }

    const totalCents = resolvedOrderItems.reduce((acc, i) => acc + i.priceCents, 0);
    const cleanLast4 = cardLast4.replace(/\D/g, "").slice(-4) || "4242";
    const orderNumber = `S365-ORD-${Date.now().toString().slice(-8)}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId,
        customerName,
        customerEmail: normalizedEmail,
        totalCents,
        cardLast4: cleanLast4,
        status: "CONFIRMED",
        items: {
          create: resolvedOrderItems,
        },
      },
      include: { items: true },
    });

    // Grant Enrollments, Product Access, Webinar Registrations
    for (const courseId of coursesToUnlock) {
      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId, courseId } },
        update: {},
        create: { userId, courseId, progressPercent: 0 },
      });
    }

    for (const [productId, licenseTier] of productsToUnlock.entries()) {
      await prisma.productAccess.upsert({
        where: { userId_productId: { userId, productId } },
        update: { licenseTier },
        create: { userId, productId, licenseTier },
      });
    }

    for (const webinarId of webinarsToUnlock) {
      const existingReg = await prisma.webinarRegistration.findUnique({
        where: { userId_webinarId: { userId, webinarId } },
      });
      if (!existingReg) {
        await prisma.webinarRegistration.create({
          data: { userId, webinarId },
        });
        await prisma.webinar.update({
          where: { id: webinarId },
          data: { seatsBooked: { increment: 1 } },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      order,
      user: sessionUser,
    });
  } catch (err) {
    console.error("Prototype checkout error:", err);
    return NextResponse.json(
      { error: "Unable to complete prototype checkout" },
      { status: 500 }
    );
  }
}
