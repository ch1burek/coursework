import { Check, Phone, Route } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import {
  isActiveOrderStatus,
  isCancellableOrderStatus,
  PAYMENT_METHOD_LABELS,
  type OrderStatus,
} from "@/lib/orders";
import { formatPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";

import { CancelOrderButton } from "./cancel-order-button";

const PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "new", label: "У черзі" },
  { status: "assigned", label: "Водій призначений" },
  { status: "arrived", label: "Водій прибув" },
  { status: "in_progress", label: "У дорозі" },
  { status: "completed", label: "Завершено" },
];

function OrderProgress({ status }: { status: OrderStatus }) {
  const currentIndex = PROGRESS_STEPS.findIndex(
    (step) => step.status === status
  );

  return (
    <div className="relative mt-6">
      <div
        aria-hidden="true"
        className="absolute top-3 right-3 left-3 hidden h-px bg-border sm:block"
      />
      <div
        aria-hidden="true"
        className="absolute top-3 left-3 hidden h-px bg-brand transition-[width] duration-500 sm:block"
        style={{
          width: `calc(${(Math.max(currentIndex, 0) / (PROGRESS_STEPS.length - 1)) * 100}% - ${currentIndex > 0 ? "1.5rem" : "0rem"})`,
        }}
      />
      <ol
        aria-label="Прогрес замовлення"
        className="relative grid gap-3 sm:grid-cols-5 sm:gap-2"
      >
        {PROGRESS_STEPS.map((step, index) => {
          const isDone = index < currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <li
              key={step.status}
              aria-current={isCurrent ? "step" : undefined}
              className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold",
                  isDone &&
                    "border-brand bg-brand text-white",
                  isCurrent &&
                    "border-brand bg-white text-brand ring-4 ring-brand-soft",
                  !isDone &&
                    !isCurrent &&
                    "border-border bg-white text-muted-foreground"
                )}
              >
                {isDone ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  "text-xs leading-tight",
                  isCurrent
                    ? "font-semibold text-foreground"
                    : isDone
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function RoutePoint({
  letter,
  label,
  value,
}: {
  letter: string;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand"
      >
        {letter}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

export default async function PassengerOrdersPage() {
  const user = await requirePageRole("passenger");

  const orders = await db.order.findMany({
    where: { passengerId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      city: { select: { name: true } },
      tariff: { select: { name: true } },
      driver: {
        select: {
          car: true,
          plate: true,
          user: { select: { name: true, phone: true } },
        },
      },
    },
  });

  const activeOrder = orders.find((order) => isActiveOrderStatus(order.status));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Мої поїздки"
        description="Поточне замовлення з прогресом виконання та історія поїздок."
        actions={<RefreshButton />}
      />

      {activeOrder && (
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-brand uppercase">
                Поточне замовлення
              </p>
              <p className="mt-1 text-lg font-semibold tracking-[-0.01em]">
                {activeOrder.city.name} · {activeOrder.tariff.name}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Створено {formatDateTime(activeOrder.createdAt)}
              </p>
            </div>
            <StatusBadge status={activeOrder.status} />
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <RoutePoint letter="А" label="Звідки" value={activeOrder.fromAddr} />
            <div
              aria-hidden="true"
              className="ml-2.5 h-4 border-l border-dashed border-border"
            />
            <RoutePoint letter="Б" label="Куди" value={activeOrder.toAddr} />
          </div>

          <OrderProgress status={activeOrder.status} />

          <dl className="mt-6 grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">Вартість</dt>
              <dd className="mt-1 text-lg font-bold tracking-[-0.02em] tabular-nums">
                {formatPrice(activeOrder.price)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Відстань</dt>
              <dd className="mt-1 font-medium">{activeOrder.distanceKm} км</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Оплата</dt>
              <dd className="mt-1 font-medium">
                {PAYMENT_METHOD_LABELS[activeOrder.paymentMethod] ??
                  activeOrder.paymentMethod}
              </dd>
            </div>
          </dl>

          {activeOrder.driver && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface p-4">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-brand"
                >
                  {activeOrder.driver.user.name
                    ?.split(" ")
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")}
                </span>
                <div className="text-sm">
                  <p className="font-semibold">
                    {activeOrder.driver.user.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {activeOrder.driver.car} · {activeOrder.driver.plate}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <a href={`tel:${activeOrder.driver.user.phone}`} />
                }
              >
                <Phone />
                {activeOrder.driver.user.phone}
              </Button>
            </div>
          )}

          {isCancellableOrderStatus(activeOrder.status) && (
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-5">
              <CancelOrderButton orderId={activeOrder.id} />
              <p className="text-xs text-muted-foreground">
                Скасувати можна, доки поїздка не почалася.
              </p>
            </div>
          )}
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-[-0.01em]">
            Історія поїздок
          </h2>
          {orders.length > 0 && (
            <span className="text-sm text-muted-foreground">
              Усього: {orders.length}
            </span>
          )}
        </div>

        {orders.length === 0 ? (
          <EmptyState
            icon={Route}
            title="Історія поїздок порожня"
            description="Ви ще не замовляли таксі. Створіть перше замовлення — це займе кілька хвилин."
            action={
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/passenger" />}
              >
                Замовити таксі
              </Button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            <ul className="divide-y divide-border sm:hidden">
              {orders.map((order) => (
                <li key={order.id} className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <StatusBadge status={order.status} />
                    <span className="text-sm font-semibold tabular-nums">
                      {formatPrice(order.price)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed">
                    {order.fromAddr} → {order.toAddr}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDateTime(order.createdAt)} · {order.city.name} ·{" "}
                    {order.tariff.name}
                  </p>
                </li>
              ))}
            </ul>

            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Дата</TableHead>
                    <TableHead>Маршрут</TableHead>
                    <TableHead className="hidden md:table-cell">Місто</TableHead>
                    <TableHead className="hidden lg:table-cell">Тариф</TableHead>
                    <TableHead className="hidden lg:table-cell">Водій</TableHead>
                    <TableHead className="hidden lg:table-cell">Оплата</TableHead>
                    <TableHead className="text-right">Ціна</TableHead>
                    <TableHead>Статус</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground sm:text-sm">
                        {formatDateTime(order.createdAt)}
                      </TableCell>
                      <TableCell className="min-w-44 max-w-60">
                        <span className="block truncate text-sm">
                          {order.fromAddr} → {order.toAddr}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground md:hidden">
                          {order.city.name} · {order.tariff.name}
                        </span>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap md:table-cell">
                        {order.city.name}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {order.tariff.name}
                      </TableCell>
                      <TableCell className="hidden min-w-40 lg:table-cell">
                        {order.driver
                          ? `${order.driver.user.name} (${order.driver.plate})`
                          : "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                          order.paymentMethod}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap font-medium tabular-nums">
                        {formatPrice(order.price)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
