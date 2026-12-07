import { headers } from "next/headers";

/** The site's public address, from NEXT_PUBLIC_APP_URL or the address the visitor used. */
export async function getSiteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\/[^/\s]+$/i.test(configured) && !/localhost|127\.0\.0\.1/.test(configured)) {
    return configured;
  }
  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "").split(",")[0].trim();
  if (!host) return "http://localhost:3000";
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  const proto = (h.get("x-forwarded-proto") || "").split(",")[0].trim() || (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}
