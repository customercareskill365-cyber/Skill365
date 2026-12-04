import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().trim().min(2).optional(),
  duration: z.string().trim().optional(),
  videoUrl: z.string().trim().optional(),
  contentMd: z.string().trim().optional(),
  takeaways: z.string().trim().optional(),
  isFree: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: { module: { include: { course: true } } },
  });
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }
  if (
    auth.user.role !== UserRole.ADMIN &&
    lesson.module.course.instructorId !== auth.user.id
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lesson update" },
      { status: 400 }
    );
  }

  const updated = await prisma.lesson.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ lesson: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: { module: { include: { course: true } } },
  });
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }
  if (
    auth.user.role !== UserRole.ADMIN &&
    lesson.module.course.instructorId !== auth.user.id
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const courseId = lesson.module.courseId;
  const durationLabel = lesson.module.course.durationLabel;
  await prisma.lesson.delete({ where: { id } });

  const remaining = await prisma.lesson.count({
    where: { module: { courseId } },
  });
  await prisma.course.update({
    where: { id: courseId },
    data: {
      lessonCountLabel: `${remaining} ${remaining === 1 ? "lesson" : "lessons"} · ${durationLabel}`,
    },
  });

  return NextResponse.json({ ok: true });
}
