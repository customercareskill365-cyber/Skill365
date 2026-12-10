import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  GOOGLE_STATE_COOKIE,
  buildGoogleAuthUrl,
  getAppBaseUrl,
  getGoogleConfig,
  getGoogleRedirectUri,
} from "@/lib/google-oauth";

export const dynamic = "force-dynamic";

/** Step 1: send the visitor to Google's account chooser. */
export async function GET(req: NextRequest) {
  const config = getGoogleConfig();
  if (!config) {
    return NextResponse.redirect(`${getAppBaseUrl(req)}/signin?error=google_not_configured`);
  }

  const state = randomBytes(24).toString("base64url");
  const res = NextResponse.redirect(
    buildGoogleAuthUrl({ clientId: config.clientId, redirectUri: getGoogleRedirectUri(req), state })
  );
  res.cookies.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production" || getAppBaseUrl(req).startsWith("https://"),
    maxAge: 60 * 10,
  });
  return res;
}
