import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ProductKind, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { slugify } from "@/lib/format";

const createProductSchema = z.object({
  itemType: z.enum(["PRODUCT", "COURSE"]),
  title: z.string().trim().min(3),
  subtitle: z.string().trim().min(3),
  description: z.string().trim().min(8),
  priceCents: z.number().int().min(0),
  teamPriceCents: z.number().int().min(0).optional(),
  kind: z.nativeEnum(ProductKind).optional(),
  category: z.string().trim().optional(),
  level: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid catalog item" },
      { status: 400 }
    );
  }

  const baseSlug = slugify(parsed.data.title) || `item-${Date.now()}`;

  if (parsed.data.itemType === "COURSE") {
    const existing = await prisma.course.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const trainer =
      (await prisma.user.findFirst({ where: { role: UserRole.TRAINER } })) || auth.user;

    const course = await prisma.course.create({
      data: {
        slug,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle,
        description: parsed.data.description,
        category: parsed.data.category || "AI & Automation",
        level: parsed.data.level || "Intermediate",
        priceCents: parsed.data.priceCents,
        // No made-up ratings: a new course starts with none.
        rating: 0,
        reviewCount: 0,
        durationLabel: "4.0 hrs",
        lessonCountLabel: "1 lesson · 4.0 hrs",
        imageUrl: "/images/course-ai-workflow.jpg",
        outcomesJson: JSON.stringify([parsed.data.subtitle]),
        instructorId: trainer.id,
        modules: {
          create: [
            {
              title: "Module 1: Overview & Setup",
              icon: "folder_open",
              durationLabel: "1 lesson · 20m",
              sortOrder: 1,
              lessons: {
                create: [
                  {
                    title: "1.1 Getting Started",
                    duration: "20:00",
                    sortOrder: 1,
                    isFree: true,
                    contentMd: `### ${parsed.data.title}\n\n${parsed.data.description}`,
                  },
                ],
              },
            },
          ],
        },
      },
    });
    return NextResponse.json({ item: course }, { status: 201 });
  }

  const existing = await prisma.product.findUnique({ where: { slug: baseSlug } });
  const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
  const kind = parsed.data.kind || ProductKind.TEMPLATE;
  const badge =
    kind === ProductKind.BUNDLE
      ? "Bundle · Save 25%"
      : kind === ProductKind.PROMPT_LIBRARY
      ? "Prompts"
      : "Template";

  const product = await prisma.product.create({
    data: {
      slug,
      kind,
      badge,
      icon: kind === ProductKind.PROMPT_LIBRARY ? "terminal" : kind === ProductKind.BUNDLE ? "inventory_2" : "dashboard_customize",
      title: parsed.data.title,
      subtitle: parsed.data.subtitle,
      description: parsed.data.description,
      priceCents: parsed.data.priceCents,
      teamPriceCents: parsed.data.teamPriceCents ?? parsed.data.priceCents * 2,
      imageUrl: "/images/product-notion-os.png",
      highlightsJson: JSON.stringify([
        { label: "Instant", sub: "Digital access" },
        { label: "Download", sub: "From your account" },
      ]),
      modulesJson: JSON.stringify([
        { icon: "menu_book", title: "Core Toolkit", description: parsed.data.description },
      ]),
    },
  });

  return NextResponse.json({ item: product }, { status: 201 });
}
