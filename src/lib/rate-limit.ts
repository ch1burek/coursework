import { headers } from "next/headers";

/**
 * Мінімальний in-memory rate limiter.
 *
 * Це «best effort» захист: на serverless кожен інстанс має власний лічильник,
 * тому ліміти не є межею безпеки, але відсікають примітивний перебір пароля
 * та скрейпінг із одного клієнта. Для жорсткіших вимог замініть реалізацію на
 * спільне сховище (Upstash Redis, Vercel Firewall тощо).
 */

type Bucket = { count: number; resetAt: number };

type RateLimitState = { buckets: Map<string, Bucket> };

const globalForRateLimit = globalThis as unknown as {
  rateLimitState?: RateLimitState;
};

const state: RateLimitState = (globalForRateLimit.rateLimitState ??= {
  buckets: new Map<string, Bucket>(),
});

const SWEEP_THRESHOLD = 1000;

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

function sweep(now: number) {
  for (const [key, bucket] of state.buckets) {
    if (bucket.resetAt <= now) {
      state.buckets.delete(key);
    }
  }
}

/**
 * Повертає `{ ok: false }`, якщо для ключа вже вичерпано ліміт у вікні.
 * Кожен виклик зараховується як спроба.
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();

  if (state.buckets.size > SWEEP_THRESHOLD) {
    sweep(now);
  }

  const bucket = state.buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    state.buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((bucket.resetAt - now) / 1000)
      ),
    };
  }

  bucket.count += 1;
  return { ok: true };
}

/**
 * Витягує IP з `x-forwarded-for`/`x-real-ip`. Приймає як `Headers`,
 * так і плаский об'єкт заголовків (як у next-auth).
 */
export function clientIpFrom(source: unknown): string | undefined {
  let forwardedFor: string | null | undefined;

  if (source instanceof Headers) {
    forwardedFor = source.get("x-forwarded-for");
    const realIp = source.get("x-real-ip");
    return normalizeIp(forwardedFor) ?? normalizeIp(realIp);
  }

  if (source && typeof source === "object" && !Array.isArray(source)) {
    const record = source as Record<string, unknown>;
    const forwarded = record["x-forwarded-for"];
    const realIp = record["x-real-ip"];
    forwardedFor = typeof forwarded === "string" ? forwarded : undefined;
    return (
      normalizeIp(forwardedFor) ??
      normalizeIp(typeof realIp === "string" ? realIp : undefined)
    );
  }

  return undefined;
}

function normalizeIp(value: string | null | undefined): string | undefined {
  const first = value?.split(",")[0]?.trim();
  return first ? first : undefined;
}

export async function getClientIp(): Promise<string> {
  const headerList = await headers();
  return clientIpFrom(headerList) ?? "unknown";
}

/** Демо-ліміти, спільні для серверних дій. */
export const RATE_LIMITS = {
  loginPerIp: { limit: 50, windowMs: 10 * 60 * 1000 },
  loginPerEmail: { limit: 5, windowMs: 10 * 60 * 1000 },
  registerPerIp: { limit: 5, windowMs: 60 * 60 * 1000 },
  distancePerUser: { limit: 20, windowMs: 60 * 1000 },
} as const;
