import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().trim().min(3).optional(),
  subtitle: z.string().trim().min(5).optional(),
  priceCents: z.number().int().min(0).optional(),
  published: z.boolean().optional(),
  level: z.string().trim().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && course.instructorId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid course update" }, { status: 400 });
  }

  const updated = await prisma.course.update({
    where: { id },
    data: {
      ...parsed.data,
      description: parsed.data.subtitle ?? course.description,
    },
  });

  return NextResponse.json({ course: updated });
}
