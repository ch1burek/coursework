"use server";

import { hash } from "bcryptjs";

import { db } from "@/lib/db";
import { registerSchema } from "@/lib/validations";

export type RegisterResult = { ok: true } | { ok: false; message: string };

export async function registerPassenger(input: unknown): Promise<RegisterResult> {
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

  return { ok: true };
}
