/**
 * Runs once when the server starts (any start method: `npm start`, `next start`,
 * or a host's own launcher). Makes sure the database exists and has its tables,
 * and loads demo data only when the database is empty.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // Fallback so the app still works if the host didn't pass DATABASE_URL.
  if (!process.env.DATABASE_URL) {
    process.env.DATABASE_URL = "file:./prod.db";
    console.warn("[startup] DATABASE_URL not set — using file:./prod.db");
  }

  const { spawnSync } = await import("node:child_process");
  const { existsSync } = await import("node:fs");
  const path = await import("node:path");

  const root = process.cwd();
  const run = (label: string, args: string[]) => {
    const result = spawnSync(process.execPath, args, {
      cwd: root,
      env: process.env,
      encoding: "utf8",
      timeout: 120_000,
    });
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
    if (result.status === 0) {
      console.log(`[startup] ${label}: ok${output ? `\n${output}` : ""}`);
      return true;
    }
    console.error(`[startup] ${label} FAILED (exit ${result.status})\n${output || result.error}`);
    return false;
  };

  const prismaCli = path.join(root, "node_modules", "prisma", "build", "index.js");
  const tsxCli = path.join(root, "node_modules", "tsx", "dist", "cli.mjs");

  if (!existsSync(prismaCli)) {
    console.error("[startup] Prisma CLI not found — run `npm install` on the server.");
    return;
  }
  if (!run("database tables", [prismaCli, "db", "push", "--skip-generate"])) return;

  if (existsSync(tsxCli)) {
    run("demo data check", [tsxCli, path.join("prisma", "seed-if-empty.ts")]);
  } else {
    console.error("[startup] tsx not found — demo data not loaded.");
  }
}
