import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole, WebinarStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().trim().min(3).optional(),
  dateLabel: z.string().trim().min(3).optional(),
  meetingUrl: z.string().trim().optional(),
  replayUrl: z.string().trim().optional(),
  status: z.nativeEnum(WebinarStatus).optional(),
  seatsTotal: z.number().int().min(1).optional(),
  published: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const webinar = await prisma.webinar.findUnique({ where: { id } });
  if (!webinar) {
    return NextResponse.json({ error: "Webinar not found" }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && webinar.hostId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webinar update" }, { status: 400 });
  }

  const updated = await prisma.webinar.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ webinar: updated });
}
