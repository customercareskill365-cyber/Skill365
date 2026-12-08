import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Delete a saved template (its creator or an Admin). Courses made from it are not touched. */
export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const t = await prisma.courseTemplate.findUnique({ where: { id } });
  if (!t) return NextResponse.json({ error: "Template not found" }, { status: 404 });
  if (auth.user.role !== UserRole.ADMIN && t.createdById !== auth.user.id) {
    return NextResponse.json({ error: "Only the person who saved it or an Admin can delete it" }, { status: 403 });
  }
  await prisma.courseTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
