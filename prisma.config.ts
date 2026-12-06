import "dotenv/config";
import { defineConfig } from "prisma/config";

// CLI (migrate, db seed, studio) працює через пряме з'єднання Neon.
// Застосунок використовує pooled DATABASE_URL у src/lib/db.ts.
// DIRECT_URL може бути відсутнім (наприклад, на CI під час `prisma generate`),
// тому підставляємо DATABASE_URL, а якщо немає жодного — лишаємо datasource
// без url, щоб генерація клієнта не падала.
const cliDatabaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  engine: "classic",
  datasource: {
    // Порожній рядок допустимий лише для `prisma generate`: команди, яким
    // потрібна БД (migrate, db seed, studio), самі попросять коректний URL.
    url: cliDatabaseUrl ?? "",
  },
});
