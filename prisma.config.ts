import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  engine: "classic",
  datasource: {
    // CLI (migrate, db seed, studio) працює через пряме з'єднання Neon.
    // Застосунок використовує pooled DATABASE_URL у src/lib/db.ts.
    url: env("DIRECT_URL"),
  },
});
