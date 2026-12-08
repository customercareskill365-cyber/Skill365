import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadManagedCourse } from "@/lib/uploads";
import { loadLaunchData, safeLink } from "@/lib/course-launch-server";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const { error } = await loadManagedCourse(auth.user, id);
  if (error) return NextResponse.json({ error: error.message }, { status: error.status });
  const course = await loadLaunchData(id);
  return NextResponse.json({ course, viewer: { id: auth.user.id, role: auth.user.role } });
}

const patchSchema = z.object({
  title: z.string().trim().min(3, "Course name must be at least 3 characters").max(200).optional(),
  subtitle: z.string().trim().min(5, "Short summary must be at least 5 characters").max(300).optional(),
  description: z.string().trim().max(5000).optional(),
  category: z.string().trim().min(2, "Category is required").max(80).optional(),
  level: z.string().trim().min(2).max(40).optional(),
  priceRupees: z.number().min(0, "Price can't be negative").max(1_000_000).optional(),
  durationLabel: z.string().trim().min(1).max(40).optional(),
  updatedLabel: z.string().trim().max(60).optional(),
  imageUrl: safeLink.refine((v) => v !== "", "Choose a thumbnail picture").optional(),
  outcomes: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  thumbnailVideoUrl: safeLink.optional(),
  previewVideoUrl: safeLink.optional(),
  resourcePageTitle: z.string().trim().max(150).optional(),
  resourcePageIntro: z.string().trim().max(3000).optional(),
});

/** Save any course field from the launch editor. */
export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const { course, error } = await loadManagedCourse(auth.user, id);
  if (error || !course) return NextResponse.json({ error: error?.message }, { status: error?.status ?? 404 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid course details" }, { status: 400 });
  }
  const d = parsed.data;

  const lessonCount = await prisma.lesson.count({ where: { module: { courseId: id } } });
  const durationLabel = d.durationLabel ?? course.durationLabel;

  await prisma.$transaction([
    prisma.course.update({
      where: { id },
      data: {
        title: d.title,
        subtitle: d.subtitle,
        description: d.description !== undefined ? d.description || d.subtitle || course.subtitle : undefined,
        category: d.category,
        level: d.level,
        priceCents: d.priceRupees !== undefined ? Math.round(d.priceRupees * 100) : undefined,
        durationLabel: d.durationLabel,
        updatedLabel: d.updatedLabel || undefined,
        imageUrl: d.imageUrl,
        outcomesJson: d.outcomes ? JSON.stringify(d.outcomes) : undefined,
        published: d.published,
        // Only Admins choose what's featured on the home page.
        featured: auth.user.role === UserRole.ADMIN ? d.featured : undefined,
        lessonCountLabel: `${lessonCount} ${lessonCount === 1 ? "lesson" : "lessons"} · ${durationLabel}`,
      },
    }),
    prisma.courseLaunch.upsert({
      where: { courseId: id },
      create: {
        courseId: id,
        thumbnailVideoUrl: d.thumbnailVideoUrl || null,
        previewVideoUrl: d.previewVideoUrl || null,
        resourcePageTitle: d.resourcePageTitle || null,
        resourcePageIntro: d.resourcePageIntro || null,
        updatedById: auth.user.id,
      },
      update: {
        thumbnailVideoUrl: d.thumbnailVideoUrl !== undefined ? d.thumbnailVideoUrl || null : undefined,
        previewVideoUrl: d.previewVideoUrl !== undefined ? d.previewVideoUrl || null : undefined,
        resourcePageTitle: d.resourcePageTitle !== undefined ? d.resourcePageTitle || null : undefined,
        resourcePageIntro: d.resourcePageIntro !== undefined ? d.resourcePageIntro || null : undefined,
        updatedById: auth.user.id,
      },
    }),
  ]);

  return NextResponse.json({ course: await loadLaunchData(id) });
}
