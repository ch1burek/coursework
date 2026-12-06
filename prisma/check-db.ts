import "dotenv/config";

import { db } from "../src/lib/db";

/**
 * Швидка перевірка продакшн-бази.
 *
 *   $env:DATABASE_URL='postgresql://...-pooler...neon.tech/neondb?sslmode=require'
 *   npm run db:check
 *
 * Скрипт використовує той самий код підключення, що й застосунок
 * (Neon-адаптер + WebSocket), тому показує саме ту помилку, яку бачить Vercel.
 */

function safeMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : "Error";
  const code = (error as { code?: unknown } | null)?.code;
  const raw = error instanceof Error ? error.message : String(error);

  // Прибираємо рядок підключення, щоб випадково не надіслати пароль.
  const message = raw.replace(/postgres(ql)?:\/\/\S+/g, "<connection-string>");

  return `${name}${typeof code === "string" ? ` (${code})` : ""}: ${message}`;
}

async function main() {
  const [cities, tariffs, drivers, users, orders, admins] = await Promise.all([
    db.city.count(),
    db.tariff.count(),
    db.driver.count(),
    db.user.count(),
    db.order.count(),
    db.user.count({ where: { role: "admin" } }),
  ]);

  console.log("Підключення до бази успішне.");
  console.log(
    `cities=${cities} tariffs=${tariffs} drivers=${drivers} users=${users} orders=${orders} admins=${admins}`
  );

  if (cities === 0) {
    console.log(
      "Міст немає: додайте їх через /admin (seed на проді не запускається)."
    );
  }

  if (admins === 0) {
    console.log(
      "Адміністраторів немає: створіть їх командою npm run create-admin."
    );
  }
}

main()
  .catch((error) => {
    console.error(`Помилка: ${safeMessage(error)}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
