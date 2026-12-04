import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name"),
  email: z.string().trim().email("Please enter a valid email address"),
  topic: z.string().trim().min(2, "Please select a topic"),
  message: z.string().trim().min(5, "Please enter a message (at least 5 characters)"),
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
  const ticketId = `S365-MSG-${timestampSuffix}`;

  return NextResponse.json(
    {
      ok: true,
      ticketId,
      message: `Thanks! Your message has been received and our team will reply to ${parsed.data.email} within 24 hours.`,
    },
    { status: 200 }
  );
}
