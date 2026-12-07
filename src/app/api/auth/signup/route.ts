import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, signSessionToken } from "@/lib/auth";
import { getSiteSettings } from "@/lib/site-settings";

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  title: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const settings = await getSiteSettings();
    if (!settings.customer.allowSignup) {
      return NextResponse.json(
        { error: "New account sign-ups are currently closed. Please contact us for access." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid sign-up details" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name,
        passwordHash,
        role: UserRole.LEARNER,
        title: parsed.data.title || "Skill 365 Learner",
        studyStreak: 1,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        title: true,
        avatarUrl: true,
        studyStreak: true,
      },
    });

    const token = await signSessionToken(
      { sub: user.id, email: user.email, role: user.role, passwordHash },
      true
    );
    await setSessionCookie(token, true);

    return NextResponse.json({
      user,
      redirectTo: "/dashboard",
    });
  } catch (err) {
    console.error("Sign-up error:", err);
    return NextResponse.json({ error: "Unable to create account" }, { status: 500 });
  }
}
