import { describe, expect, it, vi } from "vitest";

import type { Prisma } from "@/generated/prisma/client";

import {
  assignNextQueuedOrder,
  findAvailableDriverId,
  releaseDriverAndAssignNext,
} from "./assign-driver";

function createTxMock() {
  return {
    driver: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
    order: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
  };
}

type TxMock = ReturnType<typeof createTxMock>;

function asTransactionClient(tx: TxMock): Prisma.TransactionClient {
  return tx as unknown as Prisma.TransactionClient;
}

describe("findAvailableDriverId", () => {
  it("повертає null, якщо немає вільних онлайн-водіїв", async () => {
    const tx = createTxMock();
    tx.driver.findMany.mockResolvedValue([]);

    const result = await findAvailableDriverId(
      asTransactionClient(tx),
      "tariff-1"
    );

    expect(result).toBeNull();
  });

  it("шукає лише вільних онлайн-водіїв потрібного тарифу", async () => {
    const tx = createTxMock();
    tx.driver.findMany.mockResolvedValue([]);

    await findAvailableDriverId(asTransactionClient(tx), "tariff-1");

    expect(tx.driver.findMany).toHaveBeenCalledWith({
      where: {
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

    const result = await findAvailableDriverId(
      asTransactionClient(tx),
      "tariff-1"
    );

    expect(result).toBe("driver-2");
  });

  it("за однакової кількості замовлень обирає першого у списку", async () => {
    const tx = createTxMock();
    tx.driver.findMany.mockResolvedValue([
      { id: "driver-1", _count: { orders: 2 } },
      { id: "driver-2", _count: { orders: 2 } },
      { id: "driver-3", _count: { orders: 0 } },
      { id: "driver-4", _count: { orders: 0 } },
    ]);

    const result = await findAvailableDriverId(
      asTransactionClient(tx),
      "tariff-1"
    );

    expect(result).toBe("driver-3");
  });
});

describe("assignNextQueuedOrder", () => {
  it("повертає null і не змінює дані, якщо черга порожня", async () => {
    const tx = createTxMock();
    tx.order.findFirst.mockResolvedValue(null);

    const result = await assignNextQueuedOrder(
      asTransactionClient(tx),
      "driver-1",
      "tariff-1"
    );

    expect(result).toBeNull();
    expect(tx.order.update).not.toHaveBeenCalled();
    expect(tx.driver.update).not.toHaveBeenCalled();
  });

  it("бере найстаріше замовлення з черги потрібного тарифу", async () => {
    const tx = createTxMock();
    tx.order.findFirst.mockResolvedValue({ id: "order-1" });
    tx.order.update.mockResolvedValue({});
    tx.driver.update.mockResolvedValue({});

    await assignNextQueuedOrder(
      asTransactionClient(tx),
      "driver-1",
      "tariff-1"
    );

    expect(tx.order.findFirst).toHaveBeenCalledWith({
      where: { status: "new", tariffId: "tariff-1" },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
  });

  it("призначає замовлення водію та переводить його в статус busy", async () => {
    const tx = createTxMock();
    tx.order.findFirst.mockResolvedValue({ id: "order-1" });
    tx.order.update.mockResolvedValue({});
    tx.driver.update.mockResolvedValue({});

    const result = await assignNextQueuedOrder(
      asTransactionClient(tx),
      "driver-1",
      "tariff-1"
    );

    expect(result).toBe("order-1");
    expect(tx.order.update).toHaveBeenCalledWith({
      where: { id: "order-1" },
      data: { driverId: "driver-1", status: "assigned" },
    });
    expect(tx.driver.update).toHaveBeenCalledWith({
      where: { id: "driver-1" },
      data: { status: "busy" },
    });
  });
});

describe("releaseDriverAndAssignNext", () => {
  it("звільняє водія, але не шукає замовлення, якщо він офлайн", async () => {
    const tx = createTxMock();
    tx.driver.update.mockResolvedValue({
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
      select: { tariffId: true, isOnline: true },
    });
    expect(tx.order.findFirst).not.toHaveBeenCalled();
  });

  it("не призначає замовлення, якщо черга порожня", async () => {
    const tx = createTxMock();
    tx.driver.update.mockResolvedValue({
      tariffId: "tariff-1",
      isOnline: true,
    });
    tx.order.findFirst.mockResolvedValue(null);

    const result = await releaseDriverAndAssignNext(
      asTransactionClient(tx),
      "driver-1"
    );

    expect(result).toBeNull();
    expect(tx.order.update).not.toHaveBeenCalled();
  });

  it("онлайн-водію одразу віддає найстаріше замовлення з черги", async () => {
    const tx = createTxMock();
    tx.driver.update.mockResolvedValue({
      tariffId: "tariff-1",
      isOnline: true,
    });
    tx.order.findFirst.mockResolvedValue({ id: "order-1" });
    tx.order.update.mockResolvedValue({});

    const result = await releaseDriverAndAssignNext(
      asTransactionClient(tx),
      "driver-1"
    );

    expect(result).toBe("order-1");
    expect(tx.order.findFirst).toHaveBeenCalledWith({
      where: { status: "new", tariffId: "tariff-1" },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    expect(tx.driver.update).toHaveBeenNthCalledWith(1, {
      where: { id: "driver-1" },
      data: { status: "free" },
      select: { tariffId: true, isOnline: true },
    });
    expect(tx.driver.update).toHaveBeenNthCalledWith(2, {
      where: { id: "driver-1" },
      data: { status: "busy" },
    });
  });
});
