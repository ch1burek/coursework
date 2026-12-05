import type { Prisma } from "@/generated/prisma/client";

/**
 * Атомарно захоплює вільного онлайн-водія потрібного міста й тарифу.
 * Серед кандидатів першим обирається водій із найменшою кількістю
 * завершених замовлень. Якщо кандидата вже забрав інший запит,
 * переходимо до наступного.
 */
export async function claimAvailableDriver(
  tx: Prisma.TransactionClient,
  cityId: number,
  tariffId: string
): Promise<string | null> {
  const drivers = await tx.driver.findMany({
    where: {
      cityId,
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

  const candidates = [...drivers].sort(
    (a, b) =>
      a._count.orders - b._count.orders || a.id.localeCompare(b.id)
  );

  for (const candidate of candidates) {
    const claimed = await tx.driver.updateMany({
      where: {
        id: candidate.id,
        status: "free",
        isOnline: true,
      },
      data: { status: "busy" },
    });

    if (claimed.count === 1) {
      return candidate.id;
    }
  }

  return null;
}

/**
 * Атомарно віддає водію найстаріше замовлення з черги його міста й тарифу.
 * Водій спочатку захоплюється як busy, потім замовлення переводиться
 * з new в assigned. Якщо замовлення вже забрали, пробуємо наступне.
 */
export async function assignNextQueuedOrder(
  tx: Prisma.TransactionClient,
  driverId: string,
  cityId: number,
  tariffId: string
): Promise<string | null> {
  const attemptedOrderIds = new Set<string>();

  for (;;) {
    const queuedOrder = await tx.order.findFirst({
      where: { status: "new", cityId, tariffId },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });

    if (!queuedOrder) {
      return null;
    }

    if (attemptedOrderIds.has(queuedOrder.id)) {
      return null;
    }

    attemptedOrderIds.add(queuedOrder.id);

    const driverClaimed = await tx.driver.updateMany({
      where: {
        id: driverId,
        status: "free",
        isOnline: true,
      },
      data: { status: "busy" },
    });

    if (driverClaimed.count !== 1) {
      return null;
    }

    const orderClaimed = await tx.order.updateMany({
      where: { id: queuedOrder.id, status: "new" },
      data: { driverId, status: "assigned" },
    });

    if (orderClaimed.count === 1) {
      return queuedOrder.id;
    }

    // Замовлення забрав інший водій — звільняємо свого й пробуємо далі.
    await tx.driver.updateMany({
      where: { id: driverId, status: "busy" },
      data: { status: "free" },
    });
  }
}

/**
 * Звільняє водія після завершення/скасування поїздки.
 * Якщо водій онлайн і в черзі його міста та тарифу є замовлення —
 * одразу атомарно призначає найстаріше.
 */
export async function releaseDriverAndAssignNext(
  tx: Prisma.TransactionClient,
  driverId: string
): Promise<string | null> {
  const driver = await tx.driver.update({
    where: { id: driverId },
    data: { status: "free" },
    select: {
      id: true,
      cityId: true,
      tariffId: true,
      isOnline: true,
    },
  });

  if (!driver.isOnline) {
    return null;
  }

  return assignNextQueuedOrder(
    tx,
    driver.id,
    driver.cityId,
    driver.tariffId
  );
}
