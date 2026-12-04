/** Loads demo data only if the database has no users (local helper). */
import { PrismaClient } from "@prisma/client";
import { seedDemoData } from "./seed";

async function run() {
  const prisma = new PrismaClient();
  try {
    const users = await prisma.user.count();
    if (users > 0) {
      console.log(`Database already has ${users} users — skipping demo data.`);
      return;
    }
    console.log("Empty database — loading demo data…");
    await seedDemoData();
  } finally {
    await prisma.$disconnect();
  }
}

run().catch((e) => {
  console.error("Database check failed:", e);
  process.exit(1);
});
