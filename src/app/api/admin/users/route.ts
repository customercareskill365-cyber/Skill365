import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const users = await prisma.user.findMany({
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
  });

  return NextResponse.json({ users });
}
