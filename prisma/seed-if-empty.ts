/**
 * Used when the app starts on a server: loads the demo courses and accounts
 * only if the database has no users yet, so redeploys never wipe real data.
 */
import { PrismaClient } from "@prisma/client";

async function run() {
  const prisma = new PrismaClient();
  try {
    const users = await prisma.user.count();
    if (users > 0) {
      console.log(`Database already has ${users} users — skipping demo data.`);
      return;
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log("Empty database — loading demo data…");
  await import("./seed");
}

run().catch((e) => {
  console.error("Database check failed:", e);
  process.exit(1);
});
