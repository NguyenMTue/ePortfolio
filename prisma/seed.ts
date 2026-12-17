import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { resetDemoContentTables, seedDemoContent } from "../src/lib/demo-data";

const prisma = new PrismaClient();
const BCRYPT_COST = 12;

async function seedUsersFromEnv() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();

  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_COST);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        passwordHash,
        fullName: "Nguyễn Minh Tuệ (Admin)",
        role: "ADMIN",
        isActive: true,
      },
      create: {
        email: adminEmail,
        passwordHash,
        fullName: "Nguyễn Minh Tuệ (Admin)",
        role: "ADMIN",
        isActive: true,
      },
    });
    console.log(`[seed] Upserted ADMIN account: ${adminEmail}`);
  } else {
    console.log(
      "[seed] Bỏ qua tạo tài khoản ADMIN vì chưa cấu hình SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.",
    );
  }

  const verifierEmail = process.env.SEED_VERIFIER_EMAIL?.trim().toLowerCase();
  const verifierPassword = process.env.SEED_VERIFIER_PASSWORD?.trim();

  if (verifierEmail && verifierPassword) {
    const passwordHash = await bcrypt.hash(verifierPassword, BCRYPT_COST);
    await prisma.user.upsert({
      where: { email: verifierEmail },
      update: {
        passwordHash,
        fullName: "Người xác thực minh chứng (Verifier)",
        role: "VERIFIER",
        isActive: true,
      },
      create: {
        email: verifierEmail,
        passwordHash,
        fullName: "Người xác thực minh chứng (Verifier)",
        role: "VERIFIER",
        isActive: true,
      },
    });
    console.log(`[seed] Upserted VERIFIER account: ${verifierEmail}`);
  } else {
    console.log(
      "[seed] Bỏ qua tạo tài khoản VERIFIER vì chưa cấu hình SEED_VERIFIER_EMAIL / SEED_VERIFIER_PASSWORD.",
    );
  }
}

async function main() {
  const isResetDemo = process.argv.includes("--reset-demo");

  await seedUsersFromEnv();

  if (isResetDemo) {
    console.log("[seed] --reset-demo: Xóa 8 bảng nội dung M1–M7 (giữ nguyên bảng users)...");
    await resetDemoContentTables(prisma);
  }

  await seedDemoContent(prisma);
  console.log("[seed] Completed successfully.");
}

main()
  .catch((error) => {
    console.error("[seed] Failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
