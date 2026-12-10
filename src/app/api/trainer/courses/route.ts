import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { slugify } from "@/lib/format";

const createCourseSchema = z.object({
  title: z.string().trim().min(3),
  subtitle: z.string().trim().min(8),
  category: z.string().trim().min(2),
  level: z.string().trim().min(2),
  priceCents: z.number().int().min(0),
  durationLabel: z.string().trim().default("4.0 hrs"),
  imageUrl: z.string().trim().default("/images/course-ai-workflow.jpg"),
  outcomes: z.array(z.string().trim()).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createCourseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid course data" },
        { status: 400 }
      );
    }

    const baseSlug = slugify(parsed.data.title) || `course-${Date.now()}`;
    const existing = await prisma.course.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const outcomes =
      parsed.data.outcomes && parsed.data.outcomes.length > 0
        ? parsed.data.outcomes
        : [
            `Apply practical ${parsed.data.category} patterns from day one.`,
            "Complete guided hands-on workflows with production checklists.",
          ];

    const course = await prisma.course.create({
      data: {
        slug,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle,
        description: parsed.data.subtitle,
        category: parsed.data.category,
        level: parsed.data.level,
        priceCents: parsed.data.priceCents,
        // No made-up ratings: a new course starts with none.
        rating: 0,
        reviewCount: 0,
        durationLabel: parsed.data.durationLabel,
        lessonCountLabel: `1 lesson · ${parsed.data.durationLabel}`,
        imageUrl: parsed.data.imageUrl,
        outcomesJson: JSON.stringify(outcomes),
        instructorId: auth.user.id,
        modules: {
          create: [
            {
              title: "Module 1: Foundations & Core Setup",
              icon: "folder_open",
              durationLabel: "1 lesson · 20m",
              sortOrder: 1,
              lessons: {
                create: [
                  {
                    title: "1.1 Course Introduction & Architecture",
                    duration: "20:00",
                    sortOrder: 1,
                    isFree: true,
                    contentMd: `### Welcome to ${parsed.data.title}\n\nThis opening module establishes the core mental model and project workspace setup.`,
                    takeaways: "Understand core course objectives\nPrepare your working environment",
                  },
                ],
              },
            },
          ],
        },
      },
      include: {
        modules: { include: { lessons: true } },
      },
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (err) {
    console.error("Create course error:", err);
    return NextResponse.json({ error: "Unable to create course" }, { status: 500 });
  }
}
