import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ItemType, ProductKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";
import { buyerDetailsSchema } from "@/lib/buyer-details";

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
  customerName: z.string().optional(), // older clients; the buyer form's name is used
  customerEmail: z.string().optional(),
  cardLast4: z.string().optional().default("4242"),
  buyer: buyerDetailsSchema,
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const isBuyerField = issue?.path[0] === "buyer";
      return NextResponse.json(
        {
          error:
            issue?.path.length === 1 && issue.path[0] === "buyer"
              ? "Please fill in your details (name, phone, city, state and background)."
              : issue?.message || "Invalid checkout details",
          field: isBuyerField ? String(issue?.path[1] ?? "") : undefined,
        },
        { status: 400 }
      );
    }

    const { items, addonPack, cardLast4, buyer } = parsed.data;
    // The buyer form's name is the one that goes on the order.
    const customerName = buyer.fullName;

    // Checkout only works for a signed-in learner. It never signs anyone in:
    // typing an email here must not give access to that account.
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json(
        { error: "Please sign in or create a free account first, then try again." },
        { status: 401 }
      );
    }
    const userId = sessionUser.id;

    // Remember these details so next checkout is prefilled. Saved even when the
    // order can't go through yet (e.g. paid items while payments are off).
    await prisma.buyerProfile.upsert({
      where: { userId },
      update: buyer,
      create: { userId, ...buyer },
    });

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

    // Online payments are not connected yet, so only free items can be claimed.
    // Paid items stay locked until a real payment gateway confirms the payment.
    if (totalCents > 0) {
      return NextResponse.json(
        {
          error:
            "Online payments are coming soon. Paid items can't be bought yet. Please check back shortly or contact us.",
        },
        { status: 402 }
      );
    }
    const cleanLast4 = cardLast4.replace(/\D/g, "").slice(-4) || "4242";
    const orderNumber = `S365-ORD-${Date.now().toString().slice(-8)}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId,
        customerName,
        customerEmail: sessionUser.email,
        totalCents,
        cardLast4: cleanLast4,
        status: "CONFIRMED",
        items: {
          create: resolvedOrderItems,
        },
        buyerDetails: {
          create: { ...buyer, email: sessionUser.email },
        },
      },
      include: { items: true, buyerDetails: true },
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
