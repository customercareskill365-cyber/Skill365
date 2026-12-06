import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { NextRequest } from "next/server";

/**
 * "Sign in with Google" (OAuth 2.0 / OpenID Connect) without extra packages.
 * Needs two server environment variables, set in Hostinger (never in code):
 *   GOOGLE_CLIENT_ID      – from Google Cloud Console → Credentials
 *   GOOGLE_CLIENT_SECRET  – from the same screen
 * The redirect URI to register in Google is <NEXT_PUBLIC_APP_URL>/api/auth/google/callback
 */

export const GOOGLE_STATE_COOKIE = "skill365_google_state";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export function getGoogleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function getAppBaseUrl(req: NextRequest): string {
  // Use NEXT_PUBLIC_APP_URL only when it is a real web address.
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\/[^/\s]+$/i.test(configured)) return configured;

  // Otherwise use the address the visitor actually used (the host sits behind a proxy).
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "")
    .split(",")[0]
    .trim();
  if (host) {
    const proto = (req.headers.get("x-forwarded-proto") || "").split(",")[0].trim();
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
    return `${proto || (isLocal ? "http" : "https")}://${host}`;
  }
  return req.nextUrl.origin;
}

export function getGoogleRedirectUri(req: NextRequest): string {
  return `${getAppBaseUrl(req)}/api/auth/google/callback`;
}

export function buildGoogleAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export interface GoogleProfile {
  email: string;
  name: string;
  picture: string | null;
}

/** Exchanges the one-time code for Google's signed ID token and verifies it. */
export async function exchangeCodeForProfile(params: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<GoogleProfile> {
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.code,
      client_id: params.clientId,
      client_secret: params.clientSecret,
      redirect_uri: params.redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { id_token?: string; error?: string };
  if (!res.ok || !data.id_token) {
    throw new Error(`Google token exchange failed: ${data.error || res.status}`);
  }

  const { payload } = await jwtVerify(data.id_token, GOOGLE_JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: params.clientId,
  });

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!email || payload.email_verified !== true) {
    throw new Error("Google account email is missing or not verified");
  }
  const name =
    (typeof payload.name === "string" && payload.name.trim()) || email.split("@")[0];
  const picture = typeof payload.picture === "string" ? payload.picture : null;
  return { email, name, picture };
}
