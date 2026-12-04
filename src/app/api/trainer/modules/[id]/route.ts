import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().trim().min(2, "Module title must be at least 2 characters").optional(),
  durationLabel: z.string().trim().min(1).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const mod = await prisma.module.findUnique({
    where: { id },
    include: { course: true },
  });
  if (!mod) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && mod.course.instructorId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid module update" },
      { status: 400 }
    );
  }

  const updated = await prisma.module.update({
    where: { id },
    data: parsed.data,
    include: { lessons: { orderBy: { sortOrder: "asc" } } },
  });

  return NextResponse.json({ module: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const mod = await prisma.module.findUnique({
    where: { id },
    include: { course: true },
  });
  if (!mod) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && mod.course.instructorId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const courseId = mod.courseId;
  const durationLabel = mod.course.durationLabel;

  await prisma.module.delete({ where: { id } });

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
