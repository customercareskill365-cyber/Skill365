import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const [orders, users, enrollments, courses, products, webinars] = await Promise.all([
    prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        title: true,
        isActive: true,
        createdAt: true,
        _count: { select: { enrollments: true, orders: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.enrollment.findMany({
      select: { progressPercent: true, certificateCode: true },
    }),
    prisma.course.findMany({
      include: {
        instructor: { select: { name: true } },
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.product.findMany({
      include: { _count: { select: { access: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.webinar.findMany({
      include: {
        host: { select: { name: true } },
        _count: { select: { registrations: true } },
      },
      orderBy: { scheduledAt: "asc" },
    }),
  ]);

  const totalRevenueCents = orders.reduce((acc, o) => acc + o.totalCents, 0);
  const avgCompletion =
    enrollments.length > 0
      ? Math.round(
          enrollments.reduce((acc, e) => acc + e.progressPercent, 0) / enrollments.length
        )
      : 0;
  const certificatesIssued = enrollments.filter((e) => Boolean(e.certificateCode)).length;

  return NextResponse.json({
    metrics: {
      totalRevenueCents,
      totalOrders: orders.length,
      totalUsers: users.length,
      activeLearners: users.filter((u) => u.role === UserRole.LEARNER && u.isActive).length,
      totalEnrollments: enrollments.length,
      avgCompletion,
      certificatesIssued,
    },
    recentOrders: orders,
    users,
    catalog: {
      courses,
      products,
      webinars,
    },
  });
}
