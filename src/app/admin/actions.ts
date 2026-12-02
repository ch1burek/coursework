"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { releaseDriverAndAssignNext } from "@/lib/assign-driver";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isCancellableOrderStatus } from "@/lib/orders";
import {
  driverSchema,
  driverUpdateSchema,
  tariffSchema,
} from "@/lib/validations";

export type AdminActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

function revalidateAdminPages() {
  revalidatePath("/admin");
  revalidatePath("/admin/drivers");
  revalidatePath("/admin/tariffs");
  revalidatePath("/admin/orders");
  revalidatePath("/driver");
  revalidatePath("/driver/earnings");
  revalidatePath("/passenger");
  revalidatePath("/passenger/orders");
}

async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || user.role !== "admin") {
    return null;
  }

  return user;
}

export async function createDriver(input: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = driverSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const email = parsed.data.email.toLowerCase();

  const [existingUser, existingPlate, tariff] = await Promise.all([
    db.user.findUnique({ where: { email }, select: { id: true } }),
    db.driver.findUnique({
      where: { plate: parsed.data.plate },
      select: { id: true },
    }),
    db.tariff.findUnique({
      where: { id: parsed.data.tariffId },
      select: { id: true },
    }),
  ]);

  if (existingUser) {
    return { ok: false, message: "Користувач з такою поштою вже існує" };
  }

  if (existingPlate) {
    return { ok: false, message: "Водій з таким номером авто вже існує" };
  }

  if (!tariff) {
    return { ok: false, message: "Обраний тариф не знайдено" };
  }

  const passwordHash = await hash(parsed.data.password, 10);

  await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        email,
        passwordHash,
        role: "driver",
      },
    });

    await tx.driver.create({
      data: {
        userId: user.id,
        car: parsed.data.car,
        plate: parsed.data.plate,
        tariffId: parsed.data.tariffId,
      },
    });
  });

  revalidateAdminPages();

  return { ok: true, message: "Водія додано" };
}

const updateDriverSchema = driverUpdateSchema.extend({
  driverId: z.string().min(1, "Водія не знайдено"),
});

export async function updateDriver(input: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = updateDriverSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const driver = await db.driver.findUnique({
    where: { id: parsed.data.driverId },
    select: { id: true, userId: true },
  });

  if (!driver) {
    return { ok: false, message: "Водія не знайдено" };
  }

  const email = parsed.data.email.toLowerCase();

  const [existingUser, existingPlate, tariff] = await Promise.all([
    db.user.findFirst({
      where: { email, NOT: { id: driver.userId } },
      select: { id: true },
    }),
    db.driver.findFirst({
      where: { plate: parsed.data.plate, NOT: { id: driver.id } },
      select: { id: true },
    }),
    db.tariff.findUnique({
      where: { id: parsed.data.tariffId },
      select: { id: true },
    }),
  ]);

  if (existingUser) {
    return { ok: false, message: "Користувач з такою поштою вже існує" };
  }

  if (existingPlate) {
    return { ok: false, message: "Водій з таким номером авто вже існує" };
  }

  if (!tariff) {
    return { ok: false, message: "Обраний тариф не знайдено" };
  }

  const passwordHash = parsed.data.password
    ? await hash(parsed.data.password, 10)
    : undefined;

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: driver.userId },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        email,
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    await tx.driver.update({
      where: { id: driver.id },
      data: {
        car: parsed.data.car,
        plate: parsed.data.plate,
        tariffId: parsed.data.tariffId,
      },
    });
  });

  revalidateAdminPages();

  return { ok: true, message: "Дані водія оновлено" };
}

export async function deleteDriver(driverId: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  if (typeof driverId !== "string" || driverId.length === 0) {
    return { ok: false, message: "Водія не знайдено" };
  }

  const driver = await db.driver.findUnique({
    where: { id: driverId },
    select: {
      id: true,
      userId: true,
      _count: {
        select: {
          orders: {
            where: { status: { in: ["assigned", "arrived", "in_progress"] } },
          },
        },
      },
    },
  });

  if (!driver) {
    return { ok: false, message: "Водія не знайдено" };
  }

  if (driver._count.orders > 0) {
    return {
      ok: false,
      message: "Неможливо видалити водія з активним замовленням",
    };
  }

  await db.user.delete({ where: { id: driver.userId } });

  revalidateAdminPages();

  return { ok: true, message: "Водія видалено" };
}

export async function createTariff(input: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = tariffSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const existing = await db.tariff.findUnique({
    where: { name: parsed.data.name },
    select: { id: true },
  });

  if (existing) {
    return { ok: false, message: "Тариф з такою назвою вже існує" };
  }

  await db.tariff.create({ data: parsed.data });

  revalidateAdminPages();

  return { ok: true, message: "Тариф додано" };
}

const updateTariffSchema = tariffSchema.extend({
  tariffId: z.string().min(1, "Тариф не знайдено"),
});

export async function updateTariff(input: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = updateTariffSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const tariff = await db.tariff.findUnique({
    where: { id: parsed.data.tariffId },
    select: { id: true },
  });

  if (!tariff) {
    return { ok: false, message: "Тариф не знайдено" };
  }

  const existing = await db.tariff.findFirst({
    where: { name: parsed.data.name, NOT: { id: tariff.id } },
    select: { id: true },
  });

  if (existing) {
    return { ok: false, message: "Тариф з такою назвою вже існує" };
  }

  await db.tariff.update({
    where: { id: tariff.id },
    data: {
      name: parsed.data.name,
      basePrice: parsed.data.basePrice,
      pricePerKm: parsed.data.pricePerKm,
    },
  });

  revalidateAdminPages();

  return { ok: true, message: "Тариф оновлено" };
}

export async function deleteTariff(tariffId: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  if (typeof tariffId !== "string" || tariffId.length === 0) {
    return { ok: false, message: "Тариф не знайдено" };
  }

  const tariff = await db.tariff.findUnique({
    where: { id: tariffId },
    select: {
      id: true,
      _count: { select: { drivers: true, orders: true } },
    },
  });

  if (!tariff) {
    return { ok: false, message: "Тариф не знайдено" };
  }

  if (tariff._count.drivers > 0 || tariff._count.orders > 0) {
    return {
      ok: false,
      message: "Неможливо видалити тариф, який використовується",
    };
  }

  await db.tariff.delete({ where: { id: tariff.id } });

  revalidateAdminPages();

  return { ok: true, message: "Тариф видалено" };
}

const orderStatusSchema = z.object({
  orderId: z.string().min(1, "Замовлення не знайдено"),
  status: z.enum(["cancelled", "completed"]),
});

export async function changeOrderStatus(
  input: unknown
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = orderStatusSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const order = await db.order.findUnique({
    where: { id: parsed.data.orderId },
    select: { id: true, status: true, driverId: true },
  });

  if (!order) {
    return { ok: false, message: "Замовлення не знайдено" };
  }

  if (parsed.data.status === "cancelled" && !isCancellableOrderStatus(order.status)) {
    return {
      ok: false,
      message: "Поїздку вже не можна скасувати",
    };
  }

  if (parsed.data.status === "completed" && order.status !== "in_progress") {
    return {
      ok: false,
      message: "Завершити можна лише поїздку в дорозі",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data:
        parsed.data.status === "completed"
          ? { status: "completed", completedAt: new Date() }
          : { status: "cancelled" },
    });

    if (order.driverId) {
      await releaseDriverAndAssignNext(tx, order.driverId);
    }
  });

  revalidateAdminPages();

  return {
    ok: true,
    message:
      parsed.data.status === "completed"
        ? "Замовлення завершено"
        : "Замовлення скасовано",
  };
}
