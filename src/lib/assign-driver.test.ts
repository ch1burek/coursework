import { describe, expect, it, vi } from "vitest";

import type { Prisma } from "@/generated/prisma/client";

import {
  assignNextQueuedOrder,
  claimAvailableDriver,
  releaseDriverAndAssignNext,
} from "./assign-driver";

function createTxMock() {
  return {
    driver: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    order: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
  };
}

type TxMock = ReturnType<typeof createTxMock>;

function asTransactionClient(tx: TxMock): Prisma.TransactionClient {
  return tx as unknown as Prisma.TransactionClient;
}

describe("claimAvailableDriver", () => {
  it("шукає лише вільних онлайн-водіїв потрібного міста й тарифу", async () => {
    const tx = createTxMock();
    tx.driver.findMany.mockResolvedValue([]);

    const result = await claimAvailableDriver(
      asTransactionClient(tx),
      1,
      "tariff-1"
    );

    expect(result).toBeNull();
    expect(tx.driver.findMany).toHaveBeenCalledWith({
      where: {
        cityId: 1,
        tariffId: "tariff-1",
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
  });

  it("обирає водія з найменшою кількістю завершених замовлень", async () => {
    const tx = createTxMock();
    tx.driver.findMany.mockResolvedValue([
      { id: "driver-1", _count: { orders: 5 } },
      { id: "driver-2", _count: { orders: 1 } },
      { id: "driver-3", _count: { orders: 3 } },
    ]);
    tx.driver.updateMany.mockResolvedValue({ count: 1 });

    const result = await claimAvailableDriver(
      asTransactionClient(tx),
      1,
      "tariff-1"
    );

    expect(result).toBe("driver-2");
    expect(tx.driver.updateMany).toHaveBeenCalledTimes(1);
    expect(tx.driver.updateMany).toHaveBeenCalledWith({
      where: {
        id: "driver-2",
        status: "free",
        isOnline: true,
      },
      data: { status: "busy" },
    });
  });

  it("переходить до наступного кандидата, якщо водія вже забрали", async () => {
    const tx = createTxMock();
    tx.driver.findMany.mockResolvedValue([
      { id: "driver-1", _count: { orders: 0 } },
      { id: "driver-2", _count: { orders: 2 } },
    ]);
    tx.driver.updateMany
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 });

    const result = await claimAvailableDriver(
      asTransactionClient(tx),
      1,
      "tariff-1"
    );

    expect(result).toBe("driver-2");
    expect(tx.driver.updateMany).toHaveBeenCalledTimes(2);
  });

  it("повертає null, якщо всі кандидати вже зайняті", async () => {
    const tx = createTxMock();
    tx.driver.findMany.mockResolvedValue([
      { id: "driver-1", _count: { orders: 0 } },
      { id: "driver-2", _count: { orders: 1 } },
    ]);
    tx.driver.updateMany.mockResolvedValue({ count: 0 });

    const result = await claimAvailableDriver(
      asTransactionClient(tx),
      1,
      "tariff-1"
    );

    expect(result).toBeNull();
    expect(tx.driver.updateMany).toHaveBeenCalledTimes(2);
  });
});

describe("assignNextQueuedOrder", () => {
  it("повертає null і не змінює дані, якщо черга порожня", async () => {
    const tx = createTxMock();
    tx.order.findFirst.mockResolvedValue(null);

    const result = await assignNextQueuedOrder(
      asTransactionClient(tx),
      "driver-1",
      1,
      "tariff-1"
    );

    expect(result).toBeNull();
    expect(tx.driver.updateMany).not.toHaveBeenCalled();
    expect(tx.order.updateMany).not.toHaveBeenCalled();
  });

  it("бере найстаріше замовлення з черги свого міста й тарифу", async () => {
    const tx = createTxMock();
    tx.order.findFirst.mockResolvedValue({ id: "order-1" });
    tx.driver.updateMany.mockResolvedValue({ count: 1 });
    tx.order.updateMany.mockResolvedValue({ count: 1 });

    const result = await assignNextQueuedOrder(
      asTransactionClient(tx),
      "driver-1",
      1,
      "tariff-1"
    );

    expect(result).toBe("order-1");
    expect(tx.order.findFirst).toHaveBeenCalledWith({
      where: { status: "new", cityId: 1, tariffId: "tariff-1" },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    expect(tx.driver.updateMany).toHaveBeenCalledWith({
      where: {
        id: "driver-1",
        status: "free",
        isOnline: true,
      },
      data: { status: "busy" },
    });
    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: "order-1", status: "new" },
      data: { driverId: "driver-1", status: "assigned" },
    });
  });

  it("не призначає замовлення, якщо водій уже не вільний", async () => {
    const tx = createTxMock();
    tx.order.findFirst.mockResolvedValue({ id: "order-1" });
    tx.driver.updateMany.mockResolvedValue({ count: 0 });

    const result = await assignNextQueuedOrder(
      asTransactionClient(tx),
      "driver-1",
      1,
      "tariff-1"
    );

    expect(result).toBeNull();
    expect(tx.order.updateMany).not.toHaveBeenCalled();
  });

  it("пробує наступне замовлення, якщо поточне вже забрав інший водій", async () => {
    const tx = createTxMock();
    tx.order.findFirst
      .mockResolvedValueOnce({ id: "order-1" })
      .mockResolvedValueOnce({ id: "order-2" });
    tx.driver.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 });
    tx.order.updateMany
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 });

    const result = await assignNextQueuedOrder(
      asTransactionClient(tx),
      "driver-1",
      1,
      "tariff-1"
    );

    expect(result).toBe("order-2");
    expect(tx.order.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: "order-1", status: "new" },
      data: { driverId: "driver-1", status: "assigned" },
    });
    expect(tx.order.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: "order-2", status: "new" },
      data: { driverId: "driver-1", status: "assigned" },
    });
  });
});

describe("releaseDriverAndAssignNext", () => {
  it("звільняє водія, але не шукає замовлення, якщо він офлайн", async () => {
    const tx = createTxMock();
    tx.driver.update.mockResolvedValue({
      id: "driver-1",
      cityId: 1,
      tariffId: "tariff-1",
      isOnline: false,
    });

    const result = await releaseDriverAndAssignNext(
      asTransactionClient(tx),
      "driver-1"
    );

    expect(result).toBeNull();
    expect(tx.driver.update).toHaveBeenCalledWith({
      where: { id: "driver-1" },
      data: { status: "free" },
      select: {
        id: true,
        cityId: true,
        tariffId: true,
        isOnline: true,
      },
    });
    expect(tx.order.findFirst).not.toHaveBeenCalled();
  });

  it("не призначає замовлення, якщо черга порожня", async () => {
    const tx = createTxMock();
    tx.driver.update.mockResolvedValue({
      id: "driver-1",
      cityId: 1,
      tariffId: "tariff-1",
      isOnline: true,
    });
    tx.order.findFirst.mockResolvedValue(null);

    const result = await releaseDriverAndAssignNext(
      asTransactionClient(tx),
      "driver-1"
    );

    expect(result).toBeNull();
    expect(tx.driver.updateMany).not.toHaveBeenCalled();
  });

  it("онлайн-водію одразу віддає найстаріше замовлення своєї черги", async () => {
    const tx = createTxMock();
    tx.driver.update.mockResolvedValue({
      id: "driver-1",
      cityId: 1,
      tariffId: "tariff-1",
      isOnline: true,
    });
    tx.order.findFirst.mockResolvedValue({ id: "order-1" });
    tx.driver.updateMany.mockResolvedValue({ count: 1 });
    tx.order.updateMany.mockResolvedValue({ count: 1 });

    const result = await releaseDriverAndAssignNext(
      asTransactionClient(tx),
      "driver-1"
    );

    expect(result).toBe("order-1");
    expect(tx.order.findFirst).toHaveBeenCalledWith({
      where: { status: "new", cityId: 1, tariffId: "tariff-1" },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    expect(tx.driver.updateMany).toHaveBeenCalledWith({
      where: {
        id: "driver-1",
        status: "free",
        isOnline: true,
      },
      data: { status: "busy" },
    });
  });
});
