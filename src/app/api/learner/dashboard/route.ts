import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const userId = auth.user.id;

  const [enrollments, progressRows, productAccess, webinarRegistrations] =
    await Promise.all([
      prisma.enrollment.findMany({
        where: { userId },
        include: {
          course: {
            include: {
              instructor: { select: { name: true, title: true } },
              modules: {
                orderBy: { sortOrder: "asc" },
                include: {
                  lessons: {
                    orderBy: { sortOrder: "asc" },
                    select: { id: true, title: true, duration: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.lessonProgress.findMany({
        where: { userId, completed: true },
        select: { lessonId: true },
      }),
      prisma.productAccess.findMany({
        where: { userId },
        include: { product: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.webinarRegistration.findMany({
        where: { userId },
        include: {
          webinar: {
            include: { host: { select: { name: true, title: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

  const completedSet = new Set(progressRows.map((p) => p.lessonId));

  let totalLessonsAcrossEnrolled = 0;
  let completedLessonsAcrossEnrolled = 0;

  const enrichedEnrollments = enrollments.map((e) => {
    const allLessons = e.course.modules.flatMap((m) =>
      m.lessons.map((l) => ({
        ...l,
        moduleTitle: m.title,
      }))
    );
    const totalLessons = allLessons.length;
    const completedLessons = allLessons.filter((l) => completedSet.has(l.id)).length;
    const nextLesson = allLessons.find((l) => !completedSet.has(l.id)) || allLessons[0] || null;
    const computedPct =
      totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : e.progressPercent;

    totalLessonsAcrossEnrolled += totalLessons;
    completedLessonsAcrossEnrolled += completedLessons;

    return {
      id: e.id,
      progressPercent: computedPct,
      certificateCode: e.certificateCode,
      completedAt: e.completedAt,
      totalLessons,
      completedLessons,
      nextLesson,
      course: {
        id: e.course.id,
        slug: e.course.slug,
        title: e.course.title,
        category: e.course.category,
        imageUrl: e.course.imageUrl,
        instructor: e.course.instructor,
      },
    };
  });

  // Spotlight course: prioritize most progressed active course (< 100%), else first enrolled
  const spotlight =
    [...enrichedEnrollments]
      .filter((e) => e.progressPercent > 0 && e.progressPercent < 100)
      .sort((a, b) => b.progressPercent - a.progressPercent)[0] ||
    enrichedEnrollments[0] ||
    null;

  return NextResponse.json({
    user: auth.user,
    stats: {
      enrolledCourses: enrichedEnrollments.length,
      completedLessons: completedLessonsAcrossEnrolled,
      totalLessons: totalLessonsAcrossEnrolled,
      studyStreak: auth.user.studyStreak,
    },
    spotlight,
    enrollments: enrichedEnrollments,
    downloads: productAccess,
    webinars: webinarRegistrations,
  });
}
