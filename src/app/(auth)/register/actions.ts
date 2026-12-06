"use server";

import { hash } from "bcryptjs";

import { actionErrorMessage, logActionError } from "@/lib/action-error";
import { db } from "@/lib/db";
import { getClientIp, rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validations";

export type RegisterResult = { ok: true } | { ok: false; message: string };

export async function registerPassenger(input: unknown): Promise<RegisterResult> {
  const ip = await getClientIp();
  const limit = rateLimit(
    `register:${ip}`,
    RATE_LIMITS.registerPerIp.limit,
    RATE_LIMITS.registerPerIp.windowMs
  );

  if (!limit.ok) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));

    return {
      ok: false,
      message: `Забагато спроб реєстрації. Спробуйте через ${minutes} хв`,
    };
  }

  const parsed = registerSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const email = parsed.data.email.toLowerCase();

  const [existingUser, city] = await Promise.all([
    db.user.findUnique({ where: { email }, select: { id: true } }),
    db.city.findFirst({
      where: { id: parsed.data.cityId, status: "active" },
      select: { id: true },
    }),
  ]);

  if (existingUser) {
    return { ok: false, message: "Користувач з такою поштою вже існує" };
  }

  if (!city) {
    return {
      ok: false,
      message: "Обране місто недоступне для реєстрації",
    };
  }

  const passwordHash = await hash(parsed.data.password, 10);

  try {
    await db.user.create({
      data: {
        cityId: city.id,
        name: parsed.data.name,
        phone: parsed.data.phone,
        email,
        passwordHash,
        role: "passenger",
      },
    });
  } catch (error) {
    logActionError("register", error);

    return {
      ok: false,
      message: actionErrorMessage(
        error,
        "Не вдалося створити акаунт. Спробуйте ще раз"
      ),
    };
  }

  return { ok: true };
}
