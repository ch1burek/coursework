"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { releaseDriverAndAssignNext } from "@/lib/assign-driver";
import { actionErrorMessage, logActionError } from "@/lib/action-error";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  ACTIVE_ORDER_STATUSES,
  isCancellableOrderStatus,
} from "@/lib/orders";
import {
  citySchema,
  cityUpdateSchema,
  driverSchema,
  driverUpdateSchema,
  tariffSchema,
} from "@/lib/validations";

export type AdminActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

function revalidateAdminPages() {
  revalidatePath("/");
  revalidatePath("/register");
  revalidatePath("/admin");
  revalidatePath("/admin/cities");
  revalidatePath("/admin/drivers");
  revalidatePath("/admin/tariffs");
  revalidatePath("/admin/orders");
  revalidatePath("/driver");
  revalidatePath("/driver/earnings");
  revalidatePath("/passenger");
  revalidatePath("/passenger/orders");
  revalidatePath("/passenger/profile");
}

async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || user.role !== "admin") {
    return null;
  }

  return user;
}

/**
 * Виконує зміну в БД і повертає готову відповідь, якщо сталася помилка.
 * `null` означає, що зміна застосована успішно.
 */
async function runMutation(
  scope: string,
  run: () => Promise<unknown>,
  fallback: string
): Promise<AdminActionResult | null> {
  try {
    await run();
    return null;
  } catch (error) {
    logActionError(scope, error);

    return { ok: false, message: actionErrorMessage(error, fallback) };
  }
}

export async function createCity(input: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = citySchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const [sameSlug, sameName] = await Promise.all([
    db.city.findUnique({
      where: { slug: parsed.data.slug },
      select: { id: true },
    }),
    db.city.findUnique({
      where: { name: parsed.data.name },
      select: { id: true },
    }),
  ]);

  if (sameSlug) {
    return { ok: false, message: "Місто з таким ідентифікатором вже існує" };
  }

  if (sameName) {
    return { ok: false, message: "Місто з такою назвою вже існує" };
  }

  const createFailure = await runMutation(
    "create-city",
    () => db.city.create({ data: parsed.data }),
    "Не вдалося додати місто"
  );

  if (createFailure) {
    return createFailure;
  }

  revalidateAdminPages();

  return { ok: true, message: "Місто додано" };
}

export async function updateCity(input: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  const parsed = cityUpdateSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Перевірте введені дані",
    };
  }

  const city = await db.city.findUnique({
    where: { id: parsed.data.cityId },
    select: { id: true, status: true },
  });

  if (!city) {
    return { ok: false, message: "Місто не знайдено" };
  }

  const [sameSlug, sameName] = await Promise.all([
    db.city.findFirst({
      where: { slug: parsed.data.slug, NOT: { id: city.id } },
      select: { id: true },
    }),
    db.city.findFirst({
      where: { name: parsed.data.name, NOT: { id: city.id } },
      select: { id: true },
    }),
  ]);

  if (sameSlug) {
    return { ok: false, message: "Місто з таким ідентифікатором вже існує" };
  }

  if (sameName) {
    return { ok: false, message: "Місто з такою назвою вже існує" };
  }

  const activeOrders =
    city.status === "active" && parsed.data.status === "soon"
      ? await db.order.count({
          where: {
            cityId: city.id,
            status: { in: [...ACTIVE_ORDER_STATUSES] },
          },
        })
      : 0;

  if (activeOrders > 0) {
    return {
      ok: false,
      message: "Спочатку завершіть або скасуйте активні замовлення міста",
    };
  }

  const cityData = {
    slug: parsed.data.slug,
    name: parsed.data.name,
    lat: parsed.data.lat,
    lon: parsed.data.lon,
    radiusKm: parsed.data.radiusKm,
    maxTripKm: parsed.data.maxTripKm,
    status: parsed.data.status,
  };

  const updateFailure = await runMutation(
    "update-city",
    () =>
      db.$transaction(async (tx) => {
        await tx.city.update({
          where: { id: city.id },
          data: cityData,
        });

        if (cityData.status === "soon") {
          await tx.driver.updateMany({
            where: { cityId: city.id },
            data: { isOnline: false },
          });
        }
      }),
    "Не вдалося оновити місто"
  );

  if (updateFailure) {
    return updateFailure;
  }

  revalidateAdminPages();

  return { ok: true, message: "Місто оновлено" };
}

export async function deleteCity(cityId: unknown): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!admin) {
    return { ok: false, message: "Доступ заборонено" };
  }

  if (typeof cityId !== "number" || !Number.isInteger(cityId)) {
    return { ok: false, message: "Місто не знайдено" };
  }

  const city = await db.city.findUnique({
    where: { id: cityId },
    select: {
      id: true,
      _count: {
        select: {
          tariffs: true,
          drivers: true,
          users: true,
          orders: true,
        },
      },
    },
  });

  if (!city) {
    return { ok: false, message: "Місто не знайдено" };
  }

  const relatedRecords =
    city._count.tariffs +
    city._count.drivers +
    city._count.users +
    city._count.orders;

  if (relatedRecords > 0) {
    return {
      ok: false,
      message: "Неможливо видалити місто, яке використовується",
    };
  }

  const deleteFailure = await runMutation(
    "delete-city",
    () => db.city.delete({ where: { id: city.id } }),
    "Не вдалося видалити місто"
  );

  if (deleteFailure) {
    return deleteFailure;
  }

  revalidateAdminPages();

  return { ok: true, message: "Місто видалено" };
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

  const [existingUser, existingPlate, city, tariff] = await Promise.all([
    db.user.findUnique({ where: { email }, select: { id: true } }),
    db.driver.findUnique({
      where: { plate: parsed.data.plate },
      select: { id: true },
    }),
    db.city.findUnique({
      where: { id: parsed.data.cityId },
      select: { id: true },
    }),
    db.tariff.findUnique({
      where: { id: parsed.data.tariffId },
      select: { id: true, cityId: true },
    }),
  ]);

  if (existingUser) {
    return { ok: false, message: "Користувач з такою поштою вже існує" };
  }

  if (existingPlate) {
    return { ok: false, message: "Водій з таким номером авто вже існує" };
  }

  if (!city) {
    return { ok: false, message: "Місто не знайдено" };
  }

  if (!tariff || tariff.cityId !== city.id) {
    return { ok: false, message: "Тариф не належить обраному місту" };
  }

  const passwordHash = await hash(parsed.data.password, 10);

  const createFailure = await runMutation(
    "create-driver",
    () =>
      db.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: parsed.data.name,
            phone: parsed.data.phone,
            email,
            passwordHash,
            role: "driver",
            cityId: city.id,
          },
        });

        await tx.driver.create({
          data: {
            userId: user.id,
            cityId: city.id,
            car: parsed.data.car,
            plate: parsed.data.plate,
            tariffId: parsed.data.tariffId,
          },
        });
      }),
    "Не вдалося додати водія"
  );

  if (createFailure) {
    return createFailure;
  }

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
    select: {
      id: true,
      userId: true,
      cityId: true,
      _count: {
        select: {
          orders: {
            where: { status: { in: [...ACTIVE_ORDER_STATUSES] } },
          },
        },
      },
    },
  });

  if (!driver) {
    return { ok: false, message: "Водія не знайдено" };
  }

  const email = parsed.data.email.toLowerCase();

  const [existingUser, existingPlate, city, tariff] = await Promise.all([
    db.user.findFirst({
      where: { email, NOT: { id: driver.userId } },
      select: { id: true },
    }),
    db.driver.findFirst({
      where: { plate: parsed.data.plate, NOT: { id: driver.id } },
      select: { id: true },
    }),
    db.city.findUnique({
      where: { id: parsed.data.cityId },
      select: { id: true },
    }),
    db.tariff.findUnique({
      where: { id: parsed.data.tariffId },
      select: { id: true, cityId: true },
    }),
  ]);

  if (existingUser) {
    return { ok: false, message: "Користувач з такою поштою вже існує" };
  }

  if (existingPlate) {
    return { ok: false, message: "Водій з таким номером авто вже існує" };
  }

  if (!city) {
    return { ok: false, message: "Місто не знайдено" };
  }

  if (!tariff || tariff.cityId !== city.id) {
    return { ok: false, message: "Тариф не належить обраному місту" };
  }

  if (driver.cityId !== city.id && driver._count.orders > 0) {
    return {
      ok: false,
      message: "Не можна змінити місто водія з активним замовленням",
    };
  }

  const passwordHash = parsed.data.password
    ? await hash(parsed.data.password, 10)
    : undefined;

  const updateFailure = await runMutation(
    "update-driver",
    () =>
      db.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: driver.userId },
          data: {
            name: parsed.data.name,
            phone: parsed.data.phone,
            email,
            cityId: city.id,
            ...(passwordHash ? { passwordHash } : {}),
          },
        });

        await tx.driver.update({
          where: { id: driver.id },
          data: {
            cityId: city.id,
            car: parsed.data.car,
            plate: parsed.data.plate,
            tariffId: parsed.data.tariffId,
          },
        });
      }),
    "Не вдалося оновити дані водія"
  );

  if (updateFailure) {
    return updateFailure;
  }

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

  const deleteFailure = await runMutation(
    "delete-driver",
    () => db.user.delete({ where: { id: driver.userId } }),
    "Не вдалося видалити водія"
  );

  if (deleteFailure) {
    return deleteFailure;
  }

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

  const city = await db.city.findUnique({
    where: { id: parsed.data.cityId },
    select: { id: true },
  });

  if (!city) {
    return { ok: false, message: "Місто не знайдено" };
  }

  const existing = await db.tariff.findFirst({
    where: { cityId: city.id, name: parsed.data.name },
    select: { id: true },
  });

  if (existing) {
    return { ok: false, message: "Тариф з такою назвою вже існує в цьому місті" };
  }

  const createFailure = await runMutation(
    "create-tariff",
    () => db.tariff.create({ data: { ...parsed.data, cityId: city.id } }),
    "Не вдалося додати тариф"
  );

  if (createFailure) {
    return createFailure;
  }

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

  const [tariff, city] = await Promise.all([
    db.tariff.findUnique({
      where: { id: parsed.data.tariffId },
      select: {
        id: true,
        cityId: true,
        _count: { select: { drivers: true, orders: true } },
      },
    }),
    db.city.findUnique({
      where: { id: parsed.data.cityId },
      select: { id: true },
    }),
  ]);

  if (!tariff) {
    return { ok: false, message: "Тариф не знайдено" };
  }

  if (!city) {
    return { ok: false, message: "Місто не знайдено" };
  }

  if (
    tariff.cityId !== city.id &&
    (tariff._count.drivers > 0 || tariff._count.orders > 0)
  ) {
    return {
      ok: false,
      message: "Не можна перенести тариф, який уже використовується",
    };
  }

  const existing = await db.tariff.findFirst({
    where: {
      cityId: city.id,
      name: parsed.data.name,
      NOT: { id: tariff.id },
    },
    select: { id: true },
  });

  if (existing) {
    return { ok: false, message: "Тариф з такою назвою вже існує в цьому місті" };
  }

  const updateFailure = await runMutation(
    "update-tariff",
    () =>
      db.tariff.update({
        where: { id: tariff.id },
        data: {
          cityId: city.id,
          name: parsed.data.name,
          basePrice: parsed.data.basePrice,
          pricePerKm: parsed.data.pricePerKm,
        },
      }),
    "Не вдалося оновити тариф"
  );

  if (updateFailure) {
    return updateFailure;
  }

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

  const deleteFailure = await runMutation(
    "delete-tariff",
    () => db.tariff.delete({ where: { id: tariff.id } }),
    "Не вдалося видалити тариф"
  );

  if (deleteFailure) {
    return deleteFailure;
  }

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

  const changeFailure = await runMutation(
    "change-order-status",
    () =>
      db.$transaction(async (tx) => {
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
      }),
    "Не вдалося змінити статус замовлення"
  );

  if (changeFailure) {
    return changeFailure;
  }

  revalidateAdminPages();

  return {
    ok: true,
    message:
      parsed.data.status === "completed"
        ? "Замовлення завершено"
        : "Замовлення скасовано",
  };
}
