import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { clearFailures, clientIp, overLimit } from "@/lib/rate-limit";
import { hashResetToken } from "@/lib/password-reset";

export const dynamic = "force-dynamic";

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const INVALID_LINK =
  "This reset link has expired or was already used. Please ask for a new one from the sign-in page.";

const resetSchema = z.object({
  token: z.string().min(20).max(200),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200, "Password is too long"),
});

async function findUsableToken(token: string) {
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    include: { user: { select: { id: true, email: true, isActive: true } } },
  });
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now() || !row.user.isActive) return null;
  return row;
}

function tooMany() {
  return NextResponse.json(
    { error: "Too many attempts. Please wait 15 minutes and try again." },
    { status: 429 }
  );
}

/** Checks a link before showing the form, so an old link says so straight away. */
export async function GET(req: NextRequest) {
  if (overLimit(`reset-ip:${clientIp(req.headers)}`, 30, FIFTEEN_MINUTES)) return tooMany();
  const token = req.nextUrl.searchParams.get("token") || "";
  const row = token.length >= 20 && token.length <= 200 ? await findUsableToken(token) : null;
  if (!row) return NextResponse.json({ valid: false, error: INVALID_LINK });
  return NextResponse.json({ valid: true, email: row.user.email });
}

/** Sets the new password and uses up the link. */
export async function POST(req: NextRequest) {
  try {
    if (overLimit(`reset-ip:${clientIp(req.headers)}`, 30, FIFTEEN_MINUTES)) return tooMany();

    const parsed = resetSchema.safeParse(await req.json());
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json(
        { error: issue?.path[0] === "token" ? INVALID_LINK : issue?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const row = await findUsableToken(parsed.data.token);
    if (!row) return NextResponse.json({ error: INVALID_LINK }, { status: 400 });

    const passwordHash = await hashPassword(parsed.data.password);

    const done = await prisma.$transaction(async (tx) => {
      // Mark the link used only if nobody used it a moment ago (each link works once).
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (claimed.count !== 1) return false;
      // Opening the emailed link proves they own the email.
      await tx.user.update({ where: { id: row.userId }, data: { passwordHash, emailVerifiedAt: new Date() } });
      await tx.passwordResetToken.deleteMany({ where: { userId: row.userId } });
      return true;
    });
    if (!done) return NextResponse.json({ error: INVALID_LINK }, { status: 400 });

    // Lift any wrong-password lockout so they can sign in right away.
    clearFailures(`signin:${clientIp(req.headers)}:${row.user.email}`);
    clearFailures(`signin-ip:${clientIp(req.headers)}`);

    return NextResponse.json({
      ok: true,
      email: row.user.email,
      message: "Your password has been changed. You can now sign in with your new password.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Unable to reset your password right now" }, { status: 500 });
  }
}
