import { z } from "zod";

/**
 * Перевірка змінних середовища.
 *
 * Валідація навмисно поштучна й лінива: кожен споживач перевіряє лише ту
 * змінну, яка йому потрібна. Так `next build` не падає через відсутній
 * `NEXTAUTH_SECRET` у preview-оточенні, але застосунок не стартує з
 * некоректним `DATABASE_URL`.
 */

const nonEmpty = z.string().trim().min(1, "значення не задано");

const postgresUrl = z
  .string()
  .trim()
  .min(1, "значення не задано")
  .refine(
    (value) => value.startsWith("postgresql://") || value.startsWith("postgres://"),
    "очікується рядок підключення PostgreSQL"
  );

function read<T>(schema: z.ZodType<T>, name: string): T {
  const result = schema.safeParse(process.env[name]);

  if (!result.success) {
    const reason = result.error.issues[0]?.message ?? "некоректне значення";
    throw new Error(`Змінна середовища ${name}: ${reason}`);
  }

  return result.data;
}

export function getDatabaseUrl(): string {
  return read(postgresUrl, "DATABASE_URL");
}

export function getNextAuthSecret(): string {
  return read(nonEmpty, "NEXTAUTH_SECRET");
}

export function getOptionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}
