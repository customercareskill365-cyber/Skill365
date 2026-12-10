import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const user = await getSessionUser();

  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      instructor: {
        select: { id: true, name: true, title: true, avatarUrl: true },
      },
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          lessons: {
            orderBy: { sortOrder: "asc" },
            include: {
              questions: {
                include: {
                  author: { select: { name: true, role: true } },
                  responder: { select: { name: true, title: true } },
                },
                orderBy: { createdAt: "desc" },
              },
            },
          },
        },
      },
    },
  });

  // Drafts stay hidden from everyone except Admin and the course's own trainer.
  if (!course || (!course.published && user?.role !== "ADMIN" && user?.id !== course.instructorId)) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  let enrollment = null;
  let completedLessonIds: string[] = [];

  if (user) {
    enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
    });

    const lessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const progress = await prisma.lessonProgress.findMany({
      where: { userId: user.id, lessonId: { in: lessonIds }, completed: true },
      select: { lessonId: true },
    });
    completedLessonIds = progress.map((p) => p.lessonId);
  }

  const enrolled =
    Boolean(enrollment) || user?.role === "ADMIN" || user?.id === course.instructorId;

  // Locked lessons send no video link or notes, only their titles.
  const visibleCourse = {
    ...course,
    modules: course.modules.map((m) => ({
      ...m,
      lessons: m.lessons.map((l) =>
        enrolled || l.isFree
          ? l
          : { ...l, videoUrl: null, contentMd: "", takeaways: null, resourceName: null }
      ),
    })),
  };

  return NextResponse.json({
    course: visibleCourse,
    enrolled,
    enrollment,
    completedLessonIds,
  });
}
