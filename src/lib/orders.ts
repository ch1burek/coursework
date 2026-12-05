import type {
  DriverStatus,
  OrderStatus,
  PaymentMethod,
} from "@/generated/prisma/enums";

export type { DriverStatus, OrderStatus, PaymentMethod };

export const ORDER_STATUSES = [
  "new",
  "assigned",
  "arrived",
  "in_progress",
  "completed",
  "cancelled",
] as const satisfies readonly OrderStatus[];

export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = [
  "new",
  "assigned",
  "arrived",
  "in_progress",
];

export const CANCELLABLE_ORDER_STATUSES: readonly OrderStatus[] = [
  "new",
  "assigned",
  "arrived",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "У черзі",
  assigned: "Водія призначено",
  arrived: "Водій прибув",
  in_progress: "У дорозі",
  completed: "Завершено",
  cancelled: "Скасовано",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Готівка",
  card: "Картка",
};

export const DRIVER_NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  assigned: "arrived",
  arrived: "in_progress",
  in_progress: "completed",
};

export const DRIVER_STATUS_LABELS: Partial<Record<OrderStatus, string>> = {
  assigned: "Прибути на місце",
  arrived: "Почати поїздку",
  in_progress: "Завершити поїздку",
};

export const DRIVER_STATE_LABELS: Record<DriverStatus, string> = {
  free: "Вільний",
  busy: "На замовленні",
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function isActiveOrderStatus(value: string): boolean {
  return (ACTIVE_ORDER_STATUSES as readonly string[]).includes(value);
}

export function isCancellableOrderStatus(value: string): boolean {
  return (CANCELLABLE_ORDER_STATUSES as readonly string[]).includes(value);
}
