import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const lessonSchema = z.object({
  moduleId: z.string().min(1),
  title: z.string().trim().min(2),
  duration: z.string().trim().default("15:00"),
  videoUrl: z.string().trim().optional().default(""),
  contentMd: z.string().trim().min(3),
  takeaways: z.string().trim().optional().default(""),
  isFree: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = lessonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lesson payload" },
      { status: 400 }
    );
  }

  const mod = await prisma.module.findUnique({
    where: { id: parsed.data.moduleId },
    include: { course: true, lessons: true },
  });
  if (!mod) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && mod.course.instructorId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const lesson = await prisma.lesson.create({
    data: {
      moduleId: mod.id,
      title: parsed.data.title,
      duration: parsed.data.duration,
      videoUrl: parsed.data.videoUrl || "",
      contentMd: parsed.data.contentMd,
      takeaways: parsed.data.takeaways || "",
      isFree: parsed.data.isFree,
      sortOrder: mod.lessons.length + 1,
      resourceName: `lesson-${mod.lessons.length + 1}-notes.md`,
    },
  });

  const totalCount = await prisma.lesson.count({
    where: { module: { courseId: mod.courseId } },
  });
  await prisma.course.update({
    where: { id: mod.courseId },
    data: {
      lessonCountLabel: `${totalCount} lessons · ${mod.course.durationLabel}`,
    },
  });

  return NextResponse.json({ lesson }, { status: 201 });
}
