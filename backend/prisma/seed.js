require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // Seed is intentionally non-destructive. Set SEED_ADMIN_EMAIL and
  // SEED_ADMIN_PASSWORD_HASH to create a local development account.
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const passwordHash = process.env.SEED_ADMIN_PASSWORD_HASH;
  if (!email || !passwordHash) {
    console.info("Seed skipped: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD_HASH to create a development user.");
    return;
  }
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: process.env.SEED_ADMIN_NAME || "TeamFlow Admin", email, passwordHash, emailVerifiedAt: new Date() },
  });
  console.info("TeamFlow development seed completed.");
}

main().catch((error) => { console.error("Seed failed:", error.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
