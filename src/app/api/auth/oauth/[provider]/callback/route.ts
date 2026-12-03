import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, signSessionToken, getRoleDashboardPath } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL(`/signin?oauth_notice=${provider}`, appUrl));
  }

  try {
    let email = "";
    let name = "";

    if (provider === "google") {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
      if (!clientId || !clientSecret) {
        return NextResponse.redirect(new URL("/signin?oauth_notice=google", appUrl));
      }
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: `${appUrl}/api/auth/oauth/google/callback`,
          grant_type: "authorization_code",
        }),
      });
      const tokens = (await tokenRes.json()) as { access_token?: string };
      if (!tokens.access_token) {
        return NextResponse.redirect(new URL("/signin?oauth_error=google", appUrl));
      }
      const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      const profile = (await profileRes.json()) as { email?: string; name?: string };
      email = profile.email ?? "";
      name = profile.name ?? email.split("@")[0];
    } else if (provider === "linkedin") {
      const clientId = process.env.LINKEDIN_CLIENT_ID;
      const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
      if (!clientId || !clientSecret) {
        return NextResponse.redirect(new URL("/signin?oauth_notice=linkedin", appUrl));
      }
      const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: `${appUrl}/api/auth/oauth/linkedin/callback`,
          client_id: clientId,
          client_secret: clientSecret,
        }),
      });
      const tokens = (await tokenRes.json()) as { access_token?: string };
      if (!tokens.access_token) {
        return NextResponse.redirect(new URL("/signin?oauth_error=linkedin", appUrl));
      }
      const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      const profile = (await profileRes.json()) as { email?: string; name?: string };
      email = profile.email ?? "";
      name = profile.name ?? email.split("@")[0];
    }

    if (!email) {
      return NextResponse.redirect(new URL(`/signin?oauth_error=${provider}`, appUrl));
    }

    let user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          name: name || "Skill 365 Learner",
          passwordHash: await hashPassword(crypto.randomUUID()),
          role: UserRole.LEARNER,
          title: "Skill 365 Learner",
        },
      });
    }

    const token = await signSessionToken(
      { sub: user.id, email: user.email, role: user.role },
      true
    );
    await setSessionCookie(token, true);
    return NextResponse.redirect(new URL(getRoleDashboardPath(user.role), appUrl));
  } catch (err) {
    console.error("OAuth callback error:", err);
    return NextResponse.redirect(new URL(`/signin?oauth_error=${provider}`, appUrl));
  }
}
