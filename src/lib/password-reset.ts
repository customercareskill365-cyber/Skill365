import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** How long a reset link works. */
export const RESET_LINK_MINUTES = 60;

/** The secret code that goes in the emailed link (never stored as-is). */
export function newResetToken(): string {
  return randomBytes(32).toString("base64url");
}

/** What the database keeps: a hash of the code, so a leaked database can't reset passwords. */
export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
