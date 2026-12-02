import type { Prisma } from "@/generated/prisma/client";

/**
 * Знаходить вільного онлайн-водія потрібного тарифу,
 * який має найменше завершених замовлень.
 */
export async function findAvailableDriverId(
  tx: Prisma.TransactionClient,
  tariffId: string
): Promise<string | null> {
  const drivers = await tx.driver.findMany({
    where: {
      tariffId,
      isOnline: true,
      status: "free",
    },
    select: {
      id: true,
      _count: {
        select: {
          orders: { where: { status: "completed" } },
        },
      },
    },
    orderBy: { id: "asc" },
  });

  if (drivers.length === 0) {
    return null;
  }

  let best = drivers[0];

  for (const driver of drivers) {
    if (driver._count.orders < best._count.orders) {
      best = driver;
    }
  }

  return best.id;
}

/**
 * Віддає водію найстаріше замовлення з черги його тарифу.
 * Повертає id замовлення або null, якщо черга порожня.
 */
export async function assignNextQueuedOrder(
  tx: Prisma.TransactionClient,
  driverId: string,
  tariffId: string
): Promise<string | null> {
  const queuedOrder = await tx.order.findFirst({
    where: { status: "new", tariffId },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  if (!queuedOrder) {
    return null;
  }

  await tx.order.update({
    where: { id: queuedOrder.id },
    data: { driverId, status: "assigned" },
  });

  await tx.driver.update({
    where: { id: driverId },
    data: { status: "busy" },
  });

  return queuedOrder.id;
}

/**
 * Звільняє водія після завершення/скасування поїздки.
 * Якщо водій онлайн і в черзі є замовлення його тарифу —
 * одразу призначає найстаріше.
 */
export async function releaseDriverAndAssignNext(
  tx: Prisma.TransactionClient,
  driverId: string
): Promise<string | null> {
  const driver = await tx.driver.update({
    where: { id: driverId },
    data: { status: "free" },
    select: { tariffId: true, isOnline: true },
  });

  if (!driver.isOnline) {
    return null;
  }

  return assignNextQueuedOrder(tx, driverId, driver.tariffId);
}
