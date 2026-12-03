import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function toIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const webinar = await prisma.webinar.findUnique({
    where: { slug },
    include: { host: { select: { name: true } } },
  });

  if (!webinar) {
    return NextResponse.json({ error: "Webinar not found" }, { status: 404 });
  }

  const start = new Date(webinar.scheduledAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Skill 365//LMS PWA//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${webinar.id}@skill365.edu`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${webinar.title} — Skill 365 Live Webinar`,
    `DESCRIPTION:${webinar.description.replace(/\n/g, " ")} Hosted by ${webinar.host.name}. Join URL: ${webinar.meetingUrl}`,
    `LOCATION:${webinar.meetingUrl}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${webinar.slug}.ics"`,
    },
  });
}
