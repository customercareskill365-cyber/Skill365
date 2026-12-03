import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const [courses, products, webinars] = await Promise.all([
    prisma.course.findMany({
      where: { published: true },
      include: {
        instructor: {
          select: { id: true, name: true, title: true, avatarUrl: true },
        },
        modules: {
          orderBy: { sortOrder: "asc" },
          include: {
            lessons: {
              orderBy: { sortOrder: "asc" },
              select: { id: true, title: true, duration: true, isFree: true },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.product.findMany({
      where: { published: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.webinar.findMany({
      where: { published: true },
      include: {
        host: {
          select: { id: true, name: true, title: true, avatarUrl: true },
        },
      },
      orderBy: { scheduledAt: "asc" },
    }),
  ]);

  return NextResponse.json({ courses, products, webinars });
}
