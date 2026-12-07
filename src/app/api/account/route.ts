import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  requireUser,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const patchAccountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name must be 80 characters or fewer")
    .optional(),
  title: z
    .string()
    .trim()
    .max(120, "Role / title must be 120 characters or fewer")
    .nullable()
    .optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const [user, orders] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        title: true,
        avatarUrl: true,
        studyStreak: true,
        createdAt: true,
      },
    }),
    prisma.order.findMany({
      where: { userId: auth.user.id },
      include: {
        items: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!user) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  return NextResponse.json({ user, orders });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid account update payload" },
        { status: 400 }
      );
    }

    const { name, title, currentPassword, newPassword } = parsed.data;
    const updateData: {
      name?: string;
      title?: string | null;
      passwordHash?: string;
    } = {};

    if (name !== undefined) {
      updateData.name = name;
    }

    if (title !== undefined) {
      updateData.title = title && title.length > 0 ? title : null;
    }

    const wantsPasswordChange =
      Boolean(currentPassword && currentPassword.length > 0) ||
      Boolean(newPassword && newPassword.length > 0);

    if (wantsPasswordChange) {
      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { error: "Both current password and new password are required" },
          { status: 400 }
        );
      }
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters" },
          { status: 400 }
        );
      }

      const existing = await prisma.user.findUnique({
        where: { id: auth.user.id },
        select: { passwordHash: true },
      });
      if (!existing) {
        return NextResponse.json({ error: "Account not found" }, { status: 404 });
      }

      const validCurrent = await verifyPassword(currentPassword, existing.passwordHash);
      if (!validCurrent) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 400 }
        );
      }

      updateData.passwordHash = await hashPassword(newPassword);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: "No profile or password changes provided" },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: auth.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        title: true,
        avatarUrl: true,
        studyStreak: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (updateData.passwordHash) {
      // Changing the password signs out other devices; keep this one signed in.
      const token = await signSessionToken({
        sub: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role,
        passwordHash: updateData.passwordHash,
      });
      await setSessionCookie(token);
    }

    return NextResponse.json({
      ok: true,
      user: updatedUser,
      passwordUpdated: Boolean(updateData.passwordHash),
    });
  } catch (err) {
    console.error("Account update error:", err);
    return NextResponse.json(
      { error: "Unable to update account settings" },
      { status: 500 }
    );
  }
}
