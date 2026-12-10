import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  getRoleDashboardPath,
  hashPassword,
  signSessionToken,
} from "@/lib/auth";
import {
  GOOGLE_STATE_COOKIE,
  exchangeCodeForProfile,
  getAppBaseUrl,
  getGoogleConfig,
  getGoogleRedirectUri,
} from "@/lib/google-oauth";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

/** Step 2: Google sends the visitor back here; sign them in (or create a Learner). */
export async function GET(req: NextRequest) {
  const base = getAppBaseUrl(req);
  const fail = (code: string) => {
    const res = NextResponse.redirect(`${base}/signin?error=${code}`);
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    return res;
  };

  const config = getGoogleConfig();
  if (!config) return fail("google_not_configured");

  const params = req.nextUrl.searchParams;
  if (params.get("error")) return fail("google_cancelled");

  const code = params.get("code");
  const state = params.get("state");
  const expectedState = req.cookies.get(GOOGLE_STATE_COOKIE)?.value;
  if (!code || !state || !expectedState || state !== expectedState) {
    return fail("google_expired");
  }

  try {
    const profile = await exchangeCodeForProfile({
      code,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUri: getGoogleRedirectUri(req),
    });

    // Same email as an existing account → sign in to that account (any role).
    let user = await prisma.user.findUnique({ where: { email: profile.email } });

    if (user && !user.isActive) return fail("account_suspended");

    if (user) {
      const data: { avatarUrl?: string; emailVerifiedAt?: Date; passwordHash?: string } = {};
      if (!user.avatarUrl && profile.picture) data.avatarUrl = profile.picture;
      if (!user.emailVerifiedAt) {
        // Google has just proved this person owns the email. A Learner account
        // with that email whose email was never proved may have been made by
        // someone else with a password they know, so that password (and every
        // device signed in with it) stops working. The owner can set their own
        // password later with "Forgot password".
        data.emailVerifiedAt = new Date();
        if (user.role === UserRole.LEARNER) {
          data.passwordHash = await hashPassword(randomBytes(32).toString("base64url"));
        }
      }
      if (Object.keys(data).length > 0) {
        user = await prisma.user.update({ where: { id: user.id }, data });
      }
    } else {
      const settings = await getSiteSettings();
      if (!settings.customer.allowSignup) return fail("signup_closed");

      // New Google users are Learners. They get an unguessable random password,
      // so they sign in with Google. "Forgot password" lets them add a real one.
      user = await prisma.user.create({
        data: {
          email: profile.email,
          name: profile.name,
          passwordHash: await hashPassword(randomBytes(32).toString("base64url")),
          role: UserRole.LEARNER,
          title: "Skill 365 Learner",
          avatarUrl: profile.picture,
          emailVerifiedAt: new Date(),
          studyStreak: 1,
        },
      });
    }

    const token = await signSessionToken(
      { sub: user.id, email: user.email, role: user.role, passwordHash: user.passwordHash },
      true
    );
    const res = NextResponse.redirect(`${base}${getRoleDashboardPath(user.role)}`);
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production" || base.startsWith("https://"),
      maxAge: THIRTY_DAYS,
    });
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    return res;
  } catch (err) {
    console.error("Google sign-in error:", err);
    return fail("google_failed");
  }
}
