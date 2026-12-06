import "dotenv/config";

import { randomBytes } from "node:crypto";

import { hash } from "bcryptjs";

import { PrismaClient } from "../src/generated/prisma/client";

/**
 * Створює або оновлює адміністратора без запуску seed.
 *
 * Використання:
 *   ADMIN_EMAIL=admin@example.com npm run create-admin
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='…' npm run create-admin
 *
 * Якщо ADMIN_PASSWORD не заданий, скрипт згенерує випадковий пароль
 * і покаже його один раз.
 */

const directUrl = process.env.DIRECT_URL;

if (!directUrl) {
  throw new Error("Не задано змінну середовища DIRECT_URL");
}

const prisma = new PrismaClient({ datasourceUrl: directUrl });

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.ADMIN_NAME?.trim() || "Адміністратор";
  const phone = process.env.ADMIN_PHONE?.trim() || "+380000000000";
  const providedPassword = process.env.ADMIN_PASSWORD;

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error(
      "Вкажіть коректний ADMIN_EMAIL, наприклад: ADMIN_EMAIL=admin@example.com npm run create-admin"
    );
  }

  if (providedPassword && providedPassword.length < 12) {
    throw new Error("ADMIN_PASSWORD має містити щонайменше 12 символів");
  }

  const password = providedPassword ?? randomBytes(12).toString("base64url");
  const passwordHash = await hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: { name, phone, role: "admin", passwordHash },
    create: { email, name, phone, role: "admin", passwordHash },
    select: { id: true, email: true },
  });

  console.log(`Адміністратора ${user.email} створено або оновлено.`);

  if (providedPassword) {
    console.log("Пароль узято зі змінної ADMIN_PASSWORD.");
  } else {
    console.log(`Згенерований пароль (збережіть його): ${password}`);
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
