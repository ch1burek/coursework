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

  const existingUser = await db.user.findUnique({ where: { email } });

  if (existingUser) {
    return { ok: false, message: "Користувач з такою поштою вже існує" };
  }

  const passwordHash = await hash(parsed.data.password, 10);

  await db.user.create({
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      email,
      passwordHash,
      role: "passenger",
    },
  });

  return { ok: true };
}
