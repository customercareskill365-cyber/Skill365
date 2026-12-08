import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { removeCourseFilesFromDisk } from "@/lib/uploads";

const updateSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").optional(),
  subtitle: z.string().trim().min(5, "Summary must be at least 5 characters").optional(),
  category: z.string().trim().min(2, "Category is required").optional(),
  level: z.string().trim().min(2, "Level is required").optional(),
  priceCents: z.number().int().min(0, "Price must be 0 or higher").optional(),
  imageUrl: z.string().trim().min(1, "Cover image is required").optional(),
  durationLabel: z.string().trim().min(1, "Duration label is required").optional(),
  published: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && course.instructorId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid course update" },
      { status: 400 }
    );
  }

  let nextLessonCountLabel = course.lessonCountLabel;
  if (parsed.data.durationLabel && parsed.data.durationLabel !== course.durationLabel) {
    const lessonCount = await prisma.lesson.count({
      where: { module: { courseId: id } },
    });
    nextLessonCountLabel = `${lessonCount} ${lessonCount === 1 ? "lesson" : "lessons"} · ${parsed.data.durationLabel}`;
  }

  const updated = await prisma.course.update({
    where: { id },
    data: {
      ...parsed.data,
      description: parsed.data.subtitle ?? course.description,
      lessonCountLabel: nextLessonCountLabel,
    },
  });

  return NextResponse.json({ course: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && course.instructorId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await removeCourseFilesFromDisk(id);
  await prisma.course.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
