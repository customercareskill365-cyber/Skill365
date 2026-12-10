import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "skill365_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    // Never fall back to a known secret on the live site: anyone could forge a login.
    throw new Error("AUTH_SECRET is not set. Add it to the server's environment variables.");
  }
  return new TextEncoder().encode(secret || "skill365-local-dev-only-secret");
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  title: string | null;
  avatarUrl: string | null;
  studyStreak: number;
  isActive: boolean;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * A short fingerprint of the account's current password. It goes into the login
 * cookie, so changing or resetting the password signs out every other device.
 */
function passwordVersion(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("base64url").slice(0, 16);
}

export async function signSessionToken(
  payload: { sub: string; email: string; role: UserRole; passwordHash: string },
  rememberMe = false
): Promise<string> {
  const expiresIn = rememberMe ? "30d" : "7d";
  return new SignJWT({ email: payload.email, role: payload.role, pv: passwordVersion(payload.passwordHash) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<{ sub: string; email: string; role: UserRole; pv: string | null } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.role !== "string") {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role as UserRole,
      pv: typeof payload.pv === "string" ? payload.pv : null,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string, rememberMe = false): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    // Always HTTPS-only on the live site, even if NEXT_PUBLIC_APP_URL is missing.
    secure:
      process.env.NODE_ENV === "production" ||
      Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")),
    maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified) return null;

  const user = await prisma.user.findUnique({
    where: { id: verified.sub },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      title: true,
      avatarUrl: true,
      studyStreak: true,
      isActive: true,
      passwordHash: true,
    },
  });

  if (!user || !user.isActive) return null;
  // The password changed since this login: sign this device out.
  // (Logins from before this check existed carry no fingerprint and stay valid.)
  if (verified.pv && verified.pv !== passwordVersion(user.passwordHash)) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    title: user.title,
    avatarUrl: user.avatarUrl,
    studyStreak: user.studyStreak,
    isActive: user.isActive,
  };
}

export async function requireUser(): Promise<
  { user: SessionUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { user, error: null };
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<{ user: SessionUser; error: null } | { user: null; error: NextResponse }> {
  const auth = await requireUser();
  if (auth.error) return auth;
  if (!allowedRoles.includes(auth.user.role)) {
    return {
      user: null,
      error: NextResponse.json({ error: "Forbidden: insufficient role permissions" }, { status: 403 }),
    };
  }
  return { user: auth.user, error: null };
}

export function getRoleDashboardPath(role: UserRole): string {
  if (role === UserRole.ADMIN) return "/admin";
  if (role === UserRole.TRAINER) return "/trainer";
  return "/dashboard";
}
