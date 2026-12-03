import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });

    return NextResponse.json({
      ok: true,
      message: user
        ? `Prototype reset notice: A password reset link for ${email} has been queued. For instant prototype access, use the demo credentials panel on Sign In.`
        : `If an account exists for ${email}, a password reset instruction has been sent.`,
    });
  } catch {
    return NextResponse.json({ error: "Unable to process password reset request" }, { status: 500 });
  }
}
