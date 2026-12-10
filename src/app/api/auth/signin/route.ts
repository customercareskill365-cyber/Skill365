import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { blockedMinutes, clearFailures, clientIp, recordFailure } from "@/lib/rate-limit";
import {
  getRoleDashboardPath,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";

const signInSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(false),
  expectedRole: z.nativeEnum(UserRole).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = signInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid sign-in payload" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    // Wrong passwords are counted per visitor (IP) for this email, and per visitor
    // overall. Counting per email alone would let anyone lock the real owner out
    // (for example the Admin) by typing wrong passwords for their address.
    const ip = clientIp(req.headers);
    const limitKey = `signin:${ip}:${email}`;
    const ipKey = `signin-ip:${ip}`;
    // If the host doesn't pass the visitor's IP, fall back to counting per email only.
    const ipKnown = ip !== "unknown";
    const waitMinutes = Math.max(blockedMinutes(limitKey), ipKnown ? blockedMinutes(ipKey, 50) : 0);
    if (waitMinutes > 0) {
      return NextResponse.json(
        { error: `Too many wrong attempts. Please try again in ${waitMinutes} minute${waitMinutes === 1 ? "" : "s"}.` },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      recordFailure(limitKey);
      if (ipKnown) recordFailure(ipKey);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "This account is currently suspended. Please contact us through the Contact page." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      recordFailure(limitKey);
      if (ipKnown) recordFailure(ipKey);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (
      parsed.data.expectedRole &&
      user.role !== parsed.data.expectedRole &&
      user.role !== UserRole.ADMIN
    ) {
      const label = user.role.charAt(0) + user.role.slice(1).toLowerCase();
      return NextResponse.json(
        {
          error: `This email belongs to a ${label} account. Select the ${label} tab to sign in.`,
        },
        { status: 403 }
      );
    }

    clearFailures(limitKey);

    const token = await signSessionToken(
      { sub: user.id, email: user.email, role: user.role, passwordHash: user.passwordHash },
      parsed.data.rememberMe
    );
    await setSessionCookie(token, parsed.data.rememberMe);

    const targetRole = parsed.data.expectedRole ?? user.role;
    const redirectTo =
      user.role === UserRole.ADMIN && parsed.data.expectedRole
        ? getRoleDashboardPath(parsed.data.expectedRole)
        : getRoleDashboardPath(user.role);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        title: user.title,
        avatarUrl: user.avatarUrl,
        studyStreak: user.studyStreak,
      },
      redirectTo,
      selectedPortal: targetRole,
    });
  } catch (err) {
    console.error("Sign-in error:", err);
    return NextResponse.json({ error: "Unable to sign in right now" }, { status: 500 });
  }
}
