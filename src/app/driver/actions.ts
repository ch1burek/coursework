"use server";

import { revalidatePath } from "next/cache";

import {
  assignNextQueuedOrder,
  releaseDriverAndAssignNext,
} from "@/lib/assign-driver";
import { actionErrorMessage, logActionError } from "@/lib/action-error";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DRIVER_NEXT_STATUS, isOrderStatus, ORDER_STATUS_LABELS } from "@/lib/orders";

export type DriverActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

function revalidateDriverPages() {
  revalidatePath("/driver");
  revalidatePath("/driver/earnings");
  revalidatePath("/passenger");
  revalidatePath("/passenger/orders");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
}

export async function setOnlineStatus(
  isOnline: unknown
): Promise<DriverActionResult> {
  const user = await getCurrentUser();

  if (!user || user.role !== "driver") {
    return { ok: false, message: "Доступ заборонено" };
  }

  if (typeof isOnline !== "boolean") {
    return { ok: false, message: "Некоректне значення статусу" };
  }

  const driver = await db.driver.findUnique({
    where: { userId: user.id },
    select: { id: true, status: true, cityId: true, tariffId: true },
  });

  if (!driver) {
    return { ok: false, message: "Профіль водія не знайдено" };
  }

  if (!isOnline && driver.status === "busy") {
    return {
      ok: false,
      message: "Спочатку завершіть поточну поїздку",
    };
  }

  let assignedOrderId: string | null = null;

  try {
    if (isOnline) {
      assignedOrderId = await db.$transaction(async (tx) => {
        await tx.driver.update({
          where: { id: driver.id },
          data: { isOnline: true },
        });

        if (driver.status !== "free") {
          return null;
        }

        return assignNextQueuedOrder(
          tx,
          driver.id,
          driver.cityId,
          driver.tariffId
        );
      });
    } else {
      await db.driver.update({
        where: { id: driver.id },
        data: { isOnline: false },
      });
    }
  } catch (error) {
    logActionError("set-online", error);

    return {
      ok: false,
      message: actionErrorMessage(
        error,
        "Не вдалося змінити статус. Спробуйте ще раз"
      ),
    };
  }

  revalidateDriverPages();

  if (assignedOrderId) {
    return {
      ok: true,
      message: "Ви онлайн. Отримано нове замовлення з черги",
    };
  }

  return {
    ok: true,
    message: isOnline ? "Ви онлайн" : "Ви офлайн",
  };
}

export async function advanceOrderStatus(
  orderId: unknown
): Promise<DriverActionResult> {
  const user = await getCurrentUser();

  if (!user || user.role !== "driver") {
    return { ok: false, message: "Доступ заборонено" };
  }

  if (typeof orderId !== "string" || orderId.length === 0) {
    return { ok: false, message: "Замовлення не знайдено" };
  }

  const driver = await db.driver.findUnique({
    where: { userId: user.id },
    select: { id: true, status: true },
  });

  if (!driver) {
    return { ok: false, message: "Профіль водія не знайдено" };
  }

  const order = await db.order.findFirst({
    where: { id: orderId, driverId: driver.id },
    select: { id: true, status: true },
  });

  if (!order) {
    return { ok: false, message: "Замовлення не знайдено" };
  }

  const nextStatus = DRIVER_NEXT_STATUS[order.status];

  if (!nextStatus || !isOrderStatus(nextStatus)) {
    return { ok: false, message: "Для цього замовлення зміна статусу недоступна" };
  }

  try {
    await db.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data:
          nextStatus === "completed"
            ? { status: nextStatus, completedAt: new Date() }
            : { status: nextStatus },
      });

      if (nextStatus === "completed") {
        await releaseDriverAndAssignNext(tx, driver.id);
      }
    });
  } catch (error) {
    logActionError("advance-order", error);

    return {
      ok: false,
      message: actionErrorMessage(
        error,
        "Не вдалося оновити статус замовлення. Спробуйте ще раз"
      ),
    };
  }

  revalidateDriverPages();

  return {
    ok: true,
    message: `Статус оновлено: ${ORDER_STATUS_LABELS[nextStatus].toLowerCase()}`,
  };
}
