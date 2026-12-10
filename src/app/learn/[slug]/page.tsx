import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { LessonPlayerClient } from "@/components/learn/LessonPlayerClient";

export const dynamic = "force-dynamic";

export default async function LearnCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { slug } = await params;
  const { lesson } = await searchParams;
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

  if (!course) notFound();
  // Drafts stay hidden from everyone except Admin and the course's own trainer.
  if (!course.published && user?.role !== "ADMIN" && user?.id !== course.instructorId) notFound();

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

  const serializedCourse = {
    id: course.id,
    slug: course.slug,
    title: course.title,
    category: course.category,
    imageUrl: course.imageUrl,
    instructor: course.instructor,
    modules: course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      icon: m.icon,
      durationLabel: m.durationLabel,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        duration: l.duration,
        // Locked lessons send no video link or notes to the browser.
        videoUrl: enrolled || l.isFree ? l.videoUrl : null,
        contentMd: enrolled || l.isFree ? l.contentMd : "",
        takeaways: enrolled || l.isFree ? l.takeaways : null,
        resourceName: enrolled || l.isFree ? l.resourceName : null,
        isFree: l.isFree,
        sortOrder: l.sortOrder,
        questions: l.questions.map((q) => ({
          id: q.id,
          body: q.body,
          answer: q.answer,
          answeredAt: q.answeredAt ? q.answeredAt.toISOString() : null,
          createdAt: q.createdAt.toISOString(),
          author: { name: q.author.name, role: q.author.role },
          responder: q.responder,
        })),
      })),
    })),
  };

  return (
    <LessonPlayerClient
      course={serializedCourse}
      initialCompletedIds={completedLessonIds}
      initialEnrolled={enrolled}
      initialCertificateCode={enrollment?.certificateCode || null}
      initialLessonId={lesson}
    />
  );
}
