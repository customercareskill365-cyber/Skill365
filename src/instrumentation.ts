/**
 * Runs once when the server starts, however the host launches it.
 * Creates the database tables if they are missing and loads demo data
 * only into an empty database. Uses the app's own database connection,
 * so no extra command-line tools are needed on the server.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  if (!process.env.DATABASE_URL) {
    process.env.DATABASE_URL = "file:./prod.db";
    console.warn("[startup] DATABASE_URL not set — using file:./prod.db");
  }

  const { ensureDatabase } = await import("./lib/db-setup");
  await ensureDatabase();
}
