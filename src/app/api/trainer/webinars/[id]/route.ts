import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole, WebinarStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").optional(),
  description: z.string().trim().min(5, "Description must be at least 5 characters").optional(),
  dateLabel: z.string().trim().min(3, "Date & time label is required").optional(),
  priceCents: z.number().int().min(0, "Price must be 0 or higher").optional(),
  seatsTotal: z.number().int().min(1, "Seat limit must be at least 1").optional(),
  meetingUrl: z.string().trim().optional(),
  replayUrl: z.string().trim().optional(),
  status: z.nativeEnum(WebinarStatus).optional(),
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
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid webinar update" },
      { status: 400 }
    );
  }

  const nextSeatsTotal = parsed.data.seatsTotal ?? webinar.seatsTotal;
  const seatsRemaining = Math.max(0, nextSeatsTotal - webinar.seatsBooked);
  const data = {
    ...parsed.data,
    ...(parsed.data.replayUrl !== undefined
      ? { replayUrl: parsed.data.replayUrl || null }
      : {}),
    ...(parsed.data.seatsTotal !== undefined
      ? {
          badge: `Live Session · ${seatsRemaining} ${seatsRemaining === 1 ? "Seat" : "Seats"} Left`,
        }
      : {}),
  };

  const updated = await prisma.webinar.update({
    where: { id },
    data,
  });

  return NextResponse.json({ webinar: updated });
}

export async function DELETE(
  _req: NextRequest,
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

  await prisma.webinar.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
