import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireRole } from "@/lib/auth";
import { generateTemporaryPassword } from "@/lib/temp-password";

const updateUserSchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
  resetPassword: z.boolean().optional(),
  name: z.string().trim().min(2).optional(),
  title: z.string().trim().nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user permission payload" }, { status: 400 });
  }

  if (id === auth.user.id) {
    if (
      parsed.data.isActive === false ||
      (parsed.data.role !== undefined && parsed.data.role !== UserRole.ADMIN)
    ) {
      return NextResponse.json(
        { error: "Cannot demote or suspend your own active Admin account" },
        { status: 400 }
      );
    }
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const data: {
    role?: UserRole;
    isActive?: boolean;
    name?: string;
    title?: string | null;
    passwordHash?: string;
  } = {};

  if (parsed.data.role !== undefined) data.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.title !== undefined) data.title = parsed.data.title;
  let temporaryPassword: string | null = null;
  if (parsed.data.resetPassword === true) {
    temporaryPassword = generateTemporaryPassword();
    data.passwordHash = await hashPassword(temporaryPassword);
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      title: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    user: updated,
    passwordReset: parsed.data.resetPassword === true,
    temporaryPassword,
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Cannot delete your own active Admin account" },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true, deletedId: id });
}
