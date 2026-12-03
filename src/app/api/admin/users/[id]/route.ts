import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const updateUserSchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  if (id === auth.user.id) {
    const body = await req.clone().json();
    if (body.isActive === false || (body.role && body.role !== UserRole.ADMIN)) {
      return NextResponse.json(
        { error: "Cannot demote or suspend your own active Admin account" },
        { status: 400 }
      );
    }
  }

  const body = await req.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user permission payload" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: parsed.data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      title: true,
      isActive: true,
    },
  });

  return NextResponse.json({ user: updated });
}
