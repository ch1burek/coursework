import { NextResponse } from "next/server";

/**
 * Діагностика деплою: показує, які змінні середовища задані та чи відповідає
 * база. Значення змінних і рядки підключення не розкриваються.
 *
 * Відкрийте https://<домен>/api/health після деплою.
 */

export const dynamic = "force-dynamic";

function sanitize(value: string): string {
  return value
    .replace(/postgres(ql)?:\/\/\S+/g, "<connection-string>")
    .slice(0, 300);
}

function toObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function describe(error: unknown): string {
  if (error instanceof Error) {
    const code = toObject(error)?.code;

    return `${error.name}${typeof code === "string" ? ` (${code})` : ""}${
      error.message ? `: ${sanitize(error.message)}` : ""
    }`;
  }

  const record = toObject(error);

  if (record) {
    const name = typeof record.name === "string" ? record.name : "Error";
    const code = record.code;
    const message =
      typeof record.message === "string"
        ? record.message
        : typeof record.error === "string"
          ? record.error
          : safeJson(record);

    return `${name}${typeof code === "string" ? ` (${code})` : ""}${
      message ? `: ${sanitize(message)}` : ""
    }`;
  }

  return `Error: ${sanitize(String(error))}`;
}

export async function GET() {
  // На Vercel обов'язкові лише ці дві: `DATABASE_URL` для запитів і
  // `NEXTAUTH_SECRET` для сесій. `DIRECT_URL` потрібен лише локально для
  // `prisma migrate deploy`, тому його відсутність не робить сайт зламаним.
  const env = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    NEXTAUTH_SECRET: Boolean(process.env.NEXTAUTH_SECRET),
    NEXTAUTH_URL: Boolean(process.env.NEXTAUTH_URL),
    DIRECT_URL: Boolean(process.env.DIRECT_URL),
  };

  const runtime = {
    node: process.version,
    vercelEnv: process.env.VERCEL_ENV ?? null,
    region: process.env.VERCEL_REGION ?? null,
  };

  let database:
    | { ok: true; cities: number; admins: number }
    | { ok: false; error: string };

  let engine: string | null = null;

  try {
    // Імпорт усередині try: якщо `DATABASE_URL` відсутній, модуль `db.ts`
    // падає ще на завантаженні — цю помилку теж треба показати.
    const { db } = await import("@/lib/db");

    // Шлях до нативного двигуна Prisma, який визначив `db.ts`.
    engine = process.env.PRISMA_QUERY_ENGINE_LIBRARY ?? null;

    const [cities, admins] = await Promise.all([
      db.city.count(),
      db.user.count({ where: { role: "admin" } }),
    ]);

    database = { ok: true, cities, admins };
  } catch (error) {
    database = { ok: false, error: describe(error) };
  }

  const envOk = env.DATABASE_URL && env.NEXTAUTH_SECRET;
  const ok = envOk && database.ok;

  const hints: string[] = [];

  if (!env.DATABASE_URL) {
    hints.push("Немає DATABASE_URL — додайте pooled-рядок Neon для Production.");
  }

  if (!env.NEXTAUTH_SECRET) {
    hints.push("Немає NEXTAUTH_SECRET — без нього не працюють сесії та захищені сторінки.");
  }

  if (!env.NEXTAUTH_URL) {
    hints.push(
      "Немає NEXTAUTH_URL — вхід може перенаправляти на неправильний домен."
    );
  }

  if (!database.ok) {
    hints.push(
      "База не відповідає: перевірте DATABASE_URL (pooled, без лапок) і чи застосовані міграції."
    );
  }

  if (database.ok && database.cities === 0) {
    hints.push("У базі немає міст — додайте їх через /admin.");
  }

  if (database.ok && database.admins === 0) {
    hints.push("Немає адміністратора — запустіть npm run create-admin.");
  }

  return NextResponse.json(
    { ok, runtime, env, engine, database, hints },
    { status: ok ? 200 : 503 }
  );
}
