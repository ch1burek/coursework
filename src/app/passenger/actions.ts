"use server";

import { revalidatePath } from "next/cache";

import {
  claimAvailableDriver,
  releaseDriverAndAssignNext,
} from "@/lib/assign-driver";
import { actionErrorMessage, logActionError } from "@/lib/action-error";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { calcDistance, type DistanceCity } from "@/lib/distance";
import {
  ACTIVE_ORDER_STATUSES,
  isCancellableOrderStatus,
} from "@/lib/orders";
import { calcPrice } from "@/lib/pricing";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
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
  to: string,
  city: DistanceCity & { maxTripKm: number }
): Promise<DistanceResult> {
  const km = await calcDistance(from, to, city);

  if (km === null) {
    return { error: `Не вдалося знайти одну з адрес у місті ${city.name}` };
  }

  if (km > city.maxTripKm) {
    return {
      error: `Занадто далека поїздка, максимум ${city.maxTripKm} км`,
    };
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
  to: unknown,
  cityId: unknown
): Promise<DistanceResult> {
  const user = await getCurrentUser();

  if (!user || user.role !== "passenger") {
    return { error: "Доступ заборонено" };
  }

  // Кожен розрахунок — це три зовнішні запити (Nominatim × 2 + OSRM),
  // тому обмежуємо частоту, щоб не вичерпати ліміти публічних сервісів.
  const limit = rateLimit(
    `distance:${user.id}`,
    RATE_LIMITS.distancePerUser.limit,
    RATE_LIMITS.distancePerUser.windowMs
  );

  if (!limit.ok) {
    return {
      error: `Забагато запитів. Спробуйте через ${limit.retryAfterSeconds} с`,
    };
  }

  const parsed = distanceSchema.safeParse({ from, to, cityId });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Перевірте введені адреси",
    };
  }

  const [profile, city] = await Promise.all([
    db.user.findUnique({
      where: { id: user.id },
      select: { cityId: true },
    }),
    db.city.findUnique({
      where: { id: parsed.data.cityId },
      select: {
        id: true,
        name: true,
        lat: true,
        lon: true,
        radiusKm: true,
        maxTripKm: true,
        status: true,
      },
    }),
  ]);

  if (!profile?.cityId) {
    return { error: "Оберіть місто у профілі" };
  }

  if (!city) {
    return { error: "Місто не знайдено" };
  }

  if (city.status !== "active") {
    return { error: "Сервіс у цьому місті скоро з'явиться" };
  }

  if (city.id !== profile.cityId) {
    return { error: "Замовляти таксі можна лише в обраному місті" };
  }

  return resolveDistance(parsed.data.from, parsed.data.to, city);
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

  const [profile, city, tariff] = await Promise.all([
    db.user.findUnique({
      where: { id: user.id },
      select: { cityId: true },
    }),
    db.city.findUnique({
      where: { id: parsed.data.cityId },
      select: {
        id: true,
        name: true,
        lat: true,
        lon: true,
        radiusKm: true,
        maxTripKm: true,
        status: true,
      },
    }),
    db.tariff.findUnique({
      where: { id: parsed.data.tariffId },
      select: {
        id: true,
        cityId: true,
        basePrice: true,
        pricePerKm: true,
      },
    }),
  ]);

  if (!profile?.cityId) {
    return { ok: false, message: "Оберіть місто у профілі" };
  }

  if (!city) {
    return { ok: false, message: "Місто не знайдено" };
  }

  if (city.id !== profile.cityId) {
    return {
      ok: false,
      message: "Замовляти таксі можна лише в обраному місті",
    };
  }

  if (city.status !== "active") {
    return {
      ok: false,
      message: "Сервіс у цьому місті скоро з'явиться",
    };
  }

  if (!tariff || tariff.cityId !== city.id) {
    return { ok: false, message: "Обраний тариф не знайдено" };
  }

  // Не довіряємо відстані з клієнта: перераховуємо її за адресами на сервері.
  const distance = await resolveDistance(
    parsed.data.fromAddr,
    parsed.data.toAddr,
    city
  );

  if ("error" in distance) {
    return { ok: false, message: distance.error };
  }

  const price = calcPrice(tariff.basePrice, tariff.pricePerKm, distance.km);

  let result: { driverId: string | null } | { error: string };

  try {
    result = await db.$transaction(async (tx) => {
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

      const driverId = await claimAvailableDriver(tx, city.id, tariff.id);

      await tx.order.create({
        data: {
          passengerId: user.id,
          driverId,
          cityId: city.id,
          tariffId: tariff.id,
          fromAddr: parsed.data.fromAddr,
          toAddr: parsed.data.toAddr,
          distanceKm: distance.km,
          price,
          paymentMethod: parsed.data.paymentMethod,
          status: driverId ? "assigned" : "new",
        },
      });

      return { driverId };
    });
  } catch (error) {
    logActionError("create-order", error);

    return {
      ok: false,
      message: actionErrorMessage(
        error,
        "Не вдалося створити замовлення. Спробуйте ще раз"
      ),
    };
  }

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

  try {
    await db.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: "cancelled" },
      });

      if (order.driverId) {
        await releaseDriverAndAssignNext(tx, order.driverId);
      }
    });
  } catch (error) {
    logActionError("cancel-order", error);

    return {
      ok: false,
      message: actionErrorMessage(
        error,
        "Не вдалося скасувати замовлення. Спробуйте ще раз"
      ),
    };
  }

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

  const city = await db.city.findFirst({
    where: { id: parsed.data.cityId, status: "active" },
    select: { id: true },
  });

  if (!city) {
    return { ok: false, message: "Обране місто недоступне" };
  }

  try {
    await db.user.update({
      where: { id: user.id },
      data: {
        cityId: city.id,
        name: parsed.data.name,
        phone: parsed.data.phone,
      },
    });
  } catch (error) {
    logActionError("update-profile", error);

    return {
      ok: false,
      message: actionErrorMessage(
        error,
        "Не вдалося оновити профіль. Спробуйте ще раз"
      ),
    };
  }

  revalidatePath("/passenger");
  revalidatePath("/passenger/profile");

  return { ok: true, message: "Профіль оновлено" };
}
