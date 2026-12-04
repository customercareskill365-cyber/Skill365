import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const isAdmin = auth.user.role === UserRole.ADMIN;

  const [courses, webinars, questions] = await Promise.all([
    prisma.course.findMany({
      where: isAdmin ? {} : { instructorId: auth.user.id },
      include: {
        instructor: { select: { id: true, name: true, title: true } },
        modules: {
          orderBy: { sortOrder: "asc" },
          include: {
            lessons: { orderBy: { sortOrder: "asc" } },
          },
        },
        enrollments: {
          include: { user: { select: { id: true, name: true, email: true } } },
          orderBy: { progressPercent: "desc" },
        },
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.webinar.findMany({
      where: isAdmin ? {} : { hostId: auth.user.id },
      include: {
        host: { select: { id: true, name: true, title: true } },
        registrations: {
          include: { user: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { registrations: true } },
      },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.question.findMany({
      include: {
        author: { select: { name: true, email: true } },
        responder: { select: { name: true } },
        lesson: {
          select: {
            id: true,
            title: true,
            module: {
              select: {
                course: { select: { id: true, title: true, slug: true, instructorId: true } },
              },
            },
          },
        },
        webinar: {
          select: { id: true, title: true, slug: true, hostId: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const scopedQuestions = isAdmin
    ? questions
    : questions.filter(
        (q) =>
          q.lesson?.module.course.instructorId === auth.user.id ||
          q.webinar?.hostId === auth.user.id
      );

  return NextResponse.json({
    user: auth.user,
    courses,
    webinars,
    questions: scopedQuestions,
  });
}
