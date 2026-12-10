import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clientIp, ipOverLimit } from "@/lib/rate-limit";

const ONE_HOUR = 60 * 60 * 1000;

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(200),
  email: z.string().trim().email("Please enter a valid email address").max(200),
  topic: z.string().trim().min(2, "Please select a topic").max(200),
  message: z.string().trim().min(5, "Please enter a message (at least 5 characters)").max(5000),
});

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  // At most 5 messages per visitor (IP) per hour, so nobody can flood the inbox.
  if (ipOverLimit(clientIp(req.headers), "contact-ip", 5, ONE_HOUR)) {
    return NextResponse.json(
      { error: "You've sent several messages already. Please wait an hour, or email us directly." },
      { status: 429 }
    );
  }

  // Bots fill in every field, including one people never see. Pretend it worked.
  const honeypot = (rawBody as { website?: unknown } | null)?.website;
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return NextResponse.json({
      ok: true,
      ticketId: "S365-MSG-RECEIVED",
      message: "Thanks! Your message has been received and we will reply by email.",
    });
  }

  const parsed = contactSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Please complete all required fields",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const timestampSuffix = Date.now().toString().slice(-8);
  const randomSuffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  const ticketId = `S365-MSG-${timestampSuffix}${randomSuffix}`;

  // Save to the Admin "Messages" inbox
  try {
    await prisma.contactMessage.create({
      data: {
        ticketId,
        name: parsed.data.name,
        email: parsed.data.email,
        topic: parsed.data.topic,
        message: parsed.data.message,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "We couldn't send your message right now. Please try again in a moment." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      ticketId,
      message: `Thanks! Your message has been received and we will reply to ${parsed.data.email} by email.`,
    },
    { status: 200 }
  );
}
