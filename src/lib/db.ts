import path from "node:path";

import { PrismaClient } from "@/generated/prisma/client";

function resolveDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;

  if (!url) {
    throw new Error("Не задано змінну середовища DATABASE_URL");
  }

  if (!url.startsWith("file:")) {
    return url;
  }

  const filePath = url.slice("file:".length);

  if (path.isAbsolute(filePath)) {
    return url;
  }

  // Prisma CLI розв'язує file: відносно prisma/schema.prisma,
  // а зібраний Next.js застосунок — відносно кореня проєкту.
  const absolutePath = path
    .resolve(process.cwd(), "prisma", filePath)
    .replaceAll("\\", "/");

  return `file:${absolutePath}`;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: resolveDatabaseUrl(),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
