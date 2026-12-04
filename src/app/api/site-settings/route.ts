import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

/** Public, read-only copy of the live site settings. */
export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings }, { headers: { "Cache-Control": "no-store" } });
}
