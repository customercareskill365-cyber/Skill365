import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireRole } from "@/lib/auth";
import { generateTemporaryPassword } from "@/lib/temp-password";

export const dynamic = "force-dynamic";

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Please enter a valid email address"),
  role: z.nativeEnum(UserRole).default(UserRole.LEARNER),
  title: z.string().trim().optional(),
  password: z.string().optional(),
});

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

export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid user details" },
      { status: 400 }
    );
  }

  const rawPassword = parsed.data.password?.trim();
  if (rawPassword && rawPassword.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 }
    );
  }

  const defaultTitle =
    parsed.data.role === UserRole.ADMIN
      ? "Platform Administrator"
      : parsed.data.role === UserRole.TRAINER
      ? "Skill 365 Instructor"
      : "Skill 365 Learner";

  const temporaryPassword = rawPassword ? null : generateTemporaryPassword();
  const passwordHash = await hashPassword(rawPassword || temporaryPassword!);

  const user = await prisma.user.create({
    data: {
      email,
      name: parsed.data.name,
      passwordHash,
      role: parsed.data.role,
      title: parsed.data.title || defaultTitle,
      studyStreak: 0,
    },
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
  });

  return NextResponse.json({ user, temporaryPassword }, { status: 201 });
}
