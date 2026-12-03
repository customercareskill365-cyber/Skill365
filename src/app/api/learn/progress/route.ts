import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { generateCertificateCode } from "@/lib/format";

const progressSchema = z.object({
  lessonId: z.string().min(1),
  completed: z.boolean(),
});

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid progress payload" }, { status: 400 });
    }

    const { lessonId, completed } = parsed.data;
    const userId = auth.user.id;

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          include: {
            course: {
              include: {
                modules: {
                  include: { lessons: { select: { id: true } } },
                },
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const course = lesson.module.course;
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: course.id } },
    });

    if (!enrollment && auth.user.role !== "ADMIN" && auth.user.id !== course.instructorId) {
      return NextResponse.json(
        { error: "Please enroll in this course to track lesson completion" },
        { status: 403 }
      );
    }

    if (completed) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        update: { completed: true, completedAt: new Date() },
        create: { userId, lessonId, completed: true },
      });
    } else {
      await prisma.lessonProgress.deleteMany({
        where: { userId, lessonId },
      });
    }

    const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const completedRows = await prisma.lessonProgress.findMany({
      where: { userId, lessonId: { in: allLessonIds }, completed: true },
      select: { lessonId: true },
    });

    const total = allLessonIds.length;
    const done = completedRows.length;
    const progressPercent = total > 0 ? Math.round((done / total) * 100) : 0;

    let certificateCode = enrollment?.certificateCode || null;
    let completedAt = enrollment?.completedAt || null;

    if (progressPercent === 100) {
      if (!certificateCode) {
        certificateCode = generateCertificateCode(course.slug);
      }
      if (!completedAt) {
        completedAt = new Date();
      }
    }

    if (enrollment) {
      await prisma.enrollment.update({
        where: { id: enrollment.id },
        data: { progressPercent, certificateCode, completedAt },
      });
    }

    return NextResponse.json({
      ok: true,
      progressPercent,
      completedLessonIds: completedRows.map((r) => r.lessonId),
      certificateCode,
    });
  } catch (err) {
    console.error("Progress update error:", err);
    return NextResponse.json({ error: "Unable to update lesson progress" }, { status: 500 });
  }
}
