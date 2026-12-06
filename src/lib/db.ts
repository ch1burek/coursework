import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import WebSocket from "ws";

import { PrismaClient } from "@/generated/prisma/client";
import { getDatabaseUrl } from "@/lib/env";

// Node.js 20 не має глобального WebSocket, який потрібен драйверу Neon.
neonConfig.webSocketConstructor = WebSocket;

/**
 * Вказуємо Prisma, де саме лежить нативний двигун запитів.
 *
 * У зібраному Next.js застосунку шлях, який Prisma обчислила під час генерації
 * (він зберігається в клієнті), може не збігатися з реальним каталогом у
 * serverless-функції — на Vercel це призводить до помилки
 * «Prisma Client could not locate the Query Engine for runtime ...».
 * Тому шукаємо файл двигуна серед відомих каталогів і задаємо
 * `PRISMA_QUERY_ENGINE_LIBRARY` (ця змінна має приоритет над усіма
 * евристиками Prisma).
 */
const ENGINE_EXTENSION =
  process.platform === "win32"
    ? ".dll.node"
    : process.platform === "darwin"
      ? ".dylib.node"
      : ".so.node";

function resolveQueryEnginePath(): string | undefined {
  const directories = [
    join(process.cwd(), "src", "generated", "prisma"),
    join(process.cwd(), ".prisma", "client"),
    join(process.cwd(), "node_modules", ".prisma", "client"),
    join(process.cwd(), "node_modules", "@prisma", "client"),
    "/tmp/prisma-engines",
  ];

  for (const directory of directories) {
    try {
      const engine = readdirSync(directory).find(
        (name) =>
          name.includes("query_engine-") && name.endsWith(ENGINE_EXTENSION)
      );

      if (engine) {
        return join(directory, engine);
      }
    } catch {
      // Каталогу немає — пробуємо наступний.
    }
  }

  return undefined;
}

if (!process.env.PRISMA_QUERY_ENGINE_LIBRARY) {
  const enginePath = resolveQueryEnginePath();

  if (enginePath) {
    process.env.PRISMA_QUERY_ENGINE_LIBRARY = enginePath;
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const adapter = new PrismaNeon({ connectionString: getDatabaseUrl() });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
