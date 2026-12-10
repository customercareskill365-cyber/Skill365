import { prisma } from "./prisma";
import { SCHEMA_STATEMENTS } from "./db-schema-sql";

export interface DbSetupResult {
  ok: boolean;
  step: string;
  tablesCreatedOrChecked: number;
  demoDataLoaded: boolean;
  users: number | null;
  error: string | null;
  finishedAt: string;
}

/** New columns on existing tables. Keep in step with prisma/schema.prisma. */
const COLUMN_ADDITIONS = ['ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" DATETIME'];

const g = globalThis as unknown as { __skill365DbSetup?: Promise<DbSetupResult> };

function shortError(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return text.split("\n").filter(Boolean).slice(-4).join(" ").slice(0, 600);
}

async function runSetup(): Promise<DbSetupResult> {
  const result: DbSetupResult = {
    ok: false,
    step: "connect",
    tablesCreatedOrChecked: 0,
    demoDataLoaded: false,
    users: null,
    error: null,
    finishedAt: "",
  };
  try {
    // 1. Create any missing tables (safe to repeat; existing data is untouched).
    result.step = "create tables";
    for (const statement of SCHEMA_STATEMENTS) {
      await prisma.$executeRawUnsafe(statement);
      result.tablesCreatedOrChecked++;
    }

    // 1b. Columns added after a database was first created. SQLite has no
    //     "ADD COLUMN IF NOT EXISTS", so a "duplicate column" error just means
    //     it is already there.
    result.step = "add new columns";
    for (const statement of COLUMN_ADDITIONS) {
      try {
        await prisma.$executeRawUnsafe(statement);
      } catch (error) {
        if (!/duplicate column/i.test(error instanceof Error ? error.message : String(error))) throw error;
      }
    }

    // 2. Demo courses and accounts — only into an empty database, and never in
    //    production unless LOAD_DEMO_DATA=true is set on purpose.
    result.step = "check users";
    result.users = await prisma.user.count();
    const demoAllowed =
      process.env.NODE_ENV !== "production" || process.env.LOAD_DEMO_DATA === "true";
    if (result.users === 0 && demoAllowed) {
      result.step = "load demo data";
      const { seedDemoData } = await import("../../prisma/seed");
      await seedDemoData();
      result.demoDataLoaded = true;
      result.users = await prisma.user.count();
    }
    result.ok = true;
    result.step = "done";
  } catch (error) {
    result.error = shortError(error);
  }
  result.finishedAt = new Date().toISOString();
  return result;
}

/** Runs once per server process; later callers get the same result. */
export function ensureDatabase(): Promise<DbSetupResult> {
  if (!g.__skill365DbSetup) {
    g.__skill365DbSetup = runSetup().then((r) => {
      if (r.ok) {
        console.log(`[startup] database ready (users: ${r.users}${r.demoDataLoaded ? ", demo data loaded" : ""})`);
      } else {
        console.error(`[startup] database setup FAILED at "${r.step}": ${r.error}`);
        // Allow a retry on the next request instead of staying broken.
        g.__skill365DbSetup = undefined;
      }
      return r;
    });
  }
  return g.__skill365DbSetup;
}
