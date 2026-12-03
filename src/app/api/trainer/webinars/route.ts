import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole, WebinarStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { slugify } from "@/lib/format";

const webinarSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(8),
  dateLabel: z.string().trim().min(4),
  scheduledAt: z.string().optional(),
  priceCents: z.number().int().min(0).default(0),
  seatsTotal: z.number().int().min(1).default(60),
  meetingUrl: z.string().trim().default("https://meet.skill365.edu/live-room"),
  status: z.nativeEnum(WebinarStatus).default(WebinarStatus.UPCOMING),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = webinarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid webinar details" },
      { status: 400 }
    );
  }

  const baseSlug = slugify(parsed.data.title) || `webinar-${Date.now()}`;
  const existing = await prisma.webinar.findUnique({ where: { slug: baseSlug } });
  const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const webinar = await prisma.webinar.create({
    data: {
      slug,
      title: parsed.data.title,
      description: parsed.data.description,
      badge: `Live Session · ${parsed.data.seatsTotal} Seats Left`,
      dateLabel: parsed.data.dateLabel,
      scheduledAt: parsed.data.scheduledAt
        ? new Date(parsed.data.scheduledAt)
        : new Date("2026-12-22T17:00:00Z"),
      priceCents: parsed.data.priceCents,
      seatsTotal: parsed.data.seatsTotal,
      seatsBooked: 0,
      meetingUrl: parsed.data.meetingUrl,
      status: parsed.data.status,
      hostId: auth.user.id,
    },
  });

  return NextResponse.json({ webinar }, { status: 201 });
}
