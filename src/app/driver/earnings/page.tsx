import { CircleAlert, Wallet } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/orders";
import { formatPrice } from "@/lib/pricing";
import { ridesLabel } from "@/lib/plural";
import { startOfDayInTimeZone } from "@/lib/time";

export default async function DriverEarningsPage() {
  const user = await requirePageRole("driver");

  const driver = await db.driver.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (!driver) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Заробіток" description="Кабінет водія" />
        <EmptyState
          icon={CircleAlert}
          title="Профіль водія не знайдено"
          description="Зверніться до адміністратора, щоб відновити доступ до кабінету."
        />
      </div>
    );
  }

  const completedOrders = await db.order.findMany({
    where: { driverId: driver.id, status: "completed" },
    orderBy: { completedAt: "desc" },
    include: {
      passenger: { select: { name: true } },
      tariff: { select: { name: true } },
    },
  });

  const total = completedOrders.reduce((sum, order) => sum + order.price, 0);
  const average = completedOrders.length
    ? Math.round(total / completedOrders.length)
    : 0;

  const todayStart = startOfDayInTimeZone(new Date());
  const todayOrders = completedOrders.filter(
    (order) => order.completedAt && order.completedAt >= todayStart
  );
  const todayTotal = todayOrders.reduce((sum, order) => sum + order.price, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Заробіток"
        description="Завершені поїздки, суми виплат і середній чек."
        actions={<RefreshButton />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-brand p-5 text-white">
          <p className="text-xs font-medium tracking-[0.14em] text-white/70 uppercase">
            Загальна сума
          </p>
          <p className="mt-2 text-3xl font-bold tracking-[-0.02em] tabular-nums">
            {formatPrice(total)}
          </p>
          <p className="mt-1.5 text-xs text-white/70">
            За всі завершені поїздки
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Завершених поїздок
          </p>
          <p className="mt-2 text-3xl font-bold tracking-[-0.02em] tabular-nums">
            {completedOrders.length}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Поїздки зі статусом «Завершено»
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Середній чек
          </p>
          <p className="mt-2 text-3xl font-bold tracking-[-0.02em] tabular-nums">
            {completedOrders.length ? formatPrice(average) : "—"}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            На одну завершену поїздку
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Сьогодні
          </p>
          <p className="mt-2 text-3xl font-bold tracking-[-0.02em] tabular-nums">
            {formatPrice(todayTotal)}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {todayOrders.length} {ridesLabel(todayOrders.length)} сьогодні
          </p>
        </div>
      </div>

      {completedOrders.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Завершених поїздок ще немає"
          description="Щойно завершите першу поїздку, тут з'явиться сума заробітку та історія виплат."
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-6">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em]">
                Завершені поїздки
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Історія виплат за поїздками
              </p>
            </div>
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
              {completedOrders.length} {ridesLabel(completedOrders.length)}
            </span>
          </div>

          <ul className="divide-y divide-border sm:hidden">
            {completedOrders.map((order) => (
              <li key={order.id} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(order.completedAt ?? order.createdAt)}
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatPrice(order.price)}
                  </span>
                </div>
                <p className="mt-2 text-sm">
                  {order.fromAddr} → {order.toAddr}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>{order.passenger.name}</span>
                  <span>{order.tariff.name}</span>
                  <span>{order.distanceKm} км</span>
                  <span>
                    {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                      order.paymentMethod}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Дата</TableHead>
                  <TableHead>Маршрут</TableHead>
                  <TableHead className="hidden lg:table-cell">
                    Пасажир
                  </TableHead>
                  <TableHead className="hidden xl:table-cell">Тариф</TableHead>
                  <TableHead className="hidden lg:table-cell">
                    Відстань
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">Оплата</TableHead>
                  <TableHead className="text-right">Сума</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {completedOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground sm:text-sm">
                      {formatDateTime(order.completedAt ?? order.createdAt)}
                    </TableCell>
                    <TableCell className="min-w-44 max-w-64">
                      <span className="block truncate text-sm">
                        {order.fromAddr} → {order.toAddr}
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {order.passenger.name}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      {order.tariff.name}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap lg:table-cell">
                      {order.distanceKm} км
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                        order.paymentMethod}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap font-medium tabular-nums">
                      {formatPrice(order.price)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-xs text-muted-foreground"
                  >
                    Разом за {completedOrders.length}{" "}
                    {ridesLabel(completedOrders.length)}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatPrice(total)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </section>
      )}
    </div>
  );
}
