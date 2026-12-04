import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const [orders, orderTotals, orderItemsByType, users, enrollments, courses, products, webinars] =
    await Promise.all([
      prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.order.aggregate({
        _sum: { totalCents: true },
        _count: { id: true },
      }),
      prisma.orderItem.groupBy({
        by: ["itemType"],
        _sum: { priceCents: true },
        _count: { id: true },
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

  const totalRevenueCents = orderTotals._sum.totalCents ?? 0;
  const totalOrders = orderTotals._count.id ?? 0;
  const avgCompletion =
    enrollments.length > 0
      ? Math.round(
          enrollments.reduce((acc, e) => acc + e.progressPercent, 0) / enrollments.length
        )
      : 0;
  const certificatesIssued = enrollments.filter((e) => Boolean(e.certificateCode)).length;

  const revenueBreakdown = {
    courseRevenueCents:
      orderItemsByType.find((r) => r.itemType === "COURSE")?._sum.priceCents ?? 0,
    productRevenueCents:
      orderItemsByType.find((r) => r.itemType === "PRODUCT")?._sum.priceCents ?? 0,
    webinarRevenueCents:
      orderItemsByType.find((r) => r.itemType === "WEBINAR")?._sum.priceCents ?? 0,
  };

  return NextResponse.json({
    metrics: {
      totalRevenueCents,
      totalOrders,
      totalUsers: users.length,
      activeLearners: users.filter((u) => u.role === UserRole.LEARNER && u.isActive).length,
      totalEnrollments: enrollments.length,
      avgCompletion,
      certificatesIssued,
      ...revenueBreakdown,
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
