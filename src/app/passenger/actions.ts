"use server";

import { revalidatePath } from "next/cache";

import {
  findAvailableDriverId,
  releaseDriverAndAssignNext,
} from "@/lib/assign-driver";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { calcDistance, MAX_TRIP_KM } from "@/lib/distance";
import {
  ACTIVE_ORDER_STATUSES,
  isCancellableOrderStatus,
} from "@/lib/orders";
import { calcPrice } from "@/lib/pricing";
import { distanceSchema, orderSchema, profileSchema } from "@/lib/validations";

export type ActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export type CreateOrderResult =
  | { ok: true; message: string; assigned: boolean }
  | { ok: false; message: string };

export type DistanceResult = { km: number } | { error: string };

async function resolveDistance(
  from: string,
  to: string
): Promise<DistanceResult> {
  const km = await calcDistance(from, to);

  if (km === null) {
    return { error: "Не вдалося знайти одну з адрес у Вінниці" };
  }

  if (km > MAX_TRIP_KM) {
    return { error: "Занадто далека поїздка, максимум 50 км" };
  }

  return { km };
}

function revalidateOrderPages() {
  revalidatePath("/passenger");
  revalidatePath("/passenger/orders");
  revalidatePath("/driver");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
}

export async function getDistance(
  from: unknown,
  to: unknown
): Promise<DistanceResult> {
  const user = await getCurrentUser();

  if (!user || user.role !== "passenger") {
    return { error: "Доступ заборонено" };
  }

  const parsed = distanceSchema.safeParse({ from, to });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Перевірте введені адреси",
    };
  }

  return resolveDistance(parsed.data.from, parsed.data.to);
}

export async function createOrder(input: unknown): Promise<CreateOrderResult> {
  const user = await getCurrentUser();

  if (!user || user.role !== "passenger") {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = orderSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const tariff = await db.tariff.findUnique({
    where: { id: parsed.data.tariffId },
  });

  if (!tariff) {
    return { ok: false, message: "Обраний тариф не знайдено" };
  }

  // Не довіряємо відстані з клієнта: перераховуємо її за адресами на сервері.
  const distance = await resolveDistance(
    parsed.data.fromAddr,
    parsed.data.toAddr
  );

  if ("error" in distance) {
    return { ok: false, message: distance.error };
  }

  const price = calcPrice(tariff.basePrice, tariff.pricePerKm, distance.km);

  const result = await db.$transaction(async (tx) => {
    const activeOrder = await tx.order.findFirst({
      where: {
        passengerId: user.id,
        status: { in: [...ACTIVE_ORDER_STATUSES] },
      },
      select: { id: true },
    });

    if (activeOrder) {
      return { error: "У вас вже є активне замовлення" };
    }

    const driverId = await findAvailableDriverId(tx, tariff.id);

    await tx.order.create({
      data: {
        passengerId: user.id,
        driverId,
        tariffId: tariff.id,
        fromAddr: parsed.data.fromAddr,
        toAddr: parsed.data.toAddr,
        distanceKm: distance.km,
        price,
        paymentMethod: parsed.data.paymentMethod,
        status: driverId ? "assigned" : "new",
      },
    });

    if (driverId) {
      await tx.driver.update({
        where: { id: driverId },
        data: { status: "busy" },
      });
    }

    return { driverId };
  });

  if ("error" in result) {
    return {
      ok: false,
      message: result.error ?? "Не вдалося створити замовлення",
    };
  }

  revalidateOrderPages();

  return {
    ok: true,
    assigned: Boolean(result.driverId),
    message: result.driverId
      ? "Замовлення створено, водія призначено"
      : "Замовлення створено та додано в чергу",
  };
}

export async function cancelOrder(orderId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();

  if (!user || (user.role !== "passenger" && user.role !== "admin")) {
    return { ok: false, message: "Доступ заборонено" };
  }

  if (typeof orderId !== "string" || orderId.length === 0) {
    return { ok: false, message: "Замовлення не знайдено" };
  }

  const order = await db.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      passengerId: true,
      driverId: true,
      status: true,
    },
  });

  if (!order) {
    return { ok: false, message: "Замовлення не знайдено" };
  }

  if (user.role === "passenger" && order.passengerId !== user.id) {
    return { ok: false, message: "Доступ заборонено" };
  }

  if (!isCancellableOrderStatus(order.status)) {
    return {
      ok: false,
      message: "Поїздку вже не можна скасувати",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { status: "cancelled" },
    });

    if (order.driverId) {
      await releaseDriverAndAssignNext(tx, order.driverId);
    }
  });

  revalidateOrderPages();

  return { ok: true, message: "Замовлення скасовано" };
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();

  if (!user || user.role !== "passenger") {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = profileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
    },
  });

  revalidatePath("/passenger");
  revalidatePath("/passenger/profile");

  return { ok: true, message: "Профіль оновлено" };
}
