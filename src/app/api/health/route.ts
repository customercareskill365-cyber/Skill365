import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDatabase } from "@/lib/db-setup";

export const dynamic = "force-dynamic";

/** Marker for the code version, so you can tell what the host is running. */
const BUILD_MARKER = "site-editor-v4";

/**
 * Public status check: open /api/health in a browser.
 * Shows whether the database is reachable and set up. Never shows secrets.
 */
export async function GET() {
  const report: Record<string, unknown> = {
    build: BUILD_MARKER,
    node: process.version,
    databaseUrlSet: Boolean(process.env.DATABASE_URL),
    databaseKind: process.env.DATABASE_URL?.split(":")[0] ?? null,
    authSecretSet: Boolean(process.env.AUTH_SECRET),
    workingFolder: process.cwd().split("/").slice(-2).join("/"),
  };
  // Also (re)tries the database setup, and shows its result.
  report.setup = await ensureDatabase();
  try {
    report.users = await prisma.user.count();
    report.courses = await prisma.course.count();
    report.siteSettingsTable = (await prisma.siteSetting.count()) >= 0;
    report.database = "ok";
  } catch (error) {
    report.database = "error";
    report.databaseError = error instanceof Error ? error.message.split("\n").slice(-3).join(" ").slice(0, 400) : String(error);
  }
  const ok = report.database === "ok";
  return NextResponse.json(report, { status: ok ? 200 : 500, headers: { "Cache-Control": "no-store" } });
}
