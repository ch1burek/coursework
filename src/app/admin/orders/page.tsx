import { SearchX } from "lucide-react";
import Link from "next/link";

import { CityFilter } from "@/components/city-filter";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";
import { StatusBadge } from "@/components/status-badge";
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
  isOrderStatus,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import { formatPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";

import { AdminOrderActions } from "./admin-order-actions";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; city?: string }>;
}) {
  await requirePageRole("admin");

  const params = await searchParams;
  const statusFilter =
    typeof params.status === "string" && isOrderStatus(params.status)
      ? params.status
      : null;

  const cities = await db.city.findMany({
    orderBy: { name: "asc" },
    select: { id: true, slug: true, name: true },
  });

  const selectedCity =
    typeof params.city === "string"
      ? cities.find((city) => city.slug === params.city)
      : undefined;

  const [orders, grouped] = await Promise.all([
    db.order.findMany({
      where: {
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(selectedCity ? { cityId: selectedCity.id } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        passenger: { select: { name: true, phone: true } },
        city: { select: { name: true } },
        tariff: { select: { name: true } },
        driver: {
          select: {
            plate: true,
            user: { select: { name: true } },
          },
        },
      },
    }),
    db.order.groupBy({
      by: ["status"],
      where: selectedCity ? { cityId: selectedCity.id } : undefined,
      _count: { _all: true },
    }),
  ]);

  const counts = new Map(grouped.map((item) => [item.status, item._count._all]));
  const total = grouped.reduce((sum, item) => sum + item._count._all, 0);

  const filters = [
    { status: null, label: "Усі", count: total },
    ...ORDER_STATUSES.map((status) => ({
      status,
      label: ORDER_STATUS_LABELS[status],
      count: counts.get(status) ?? 0,
    })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Замовлення"
        description="Усі замовлення сервісу та керування їхнім станом."
        actions={<RefreshButton />}
      />

      <CityFilter
        cities={cities}
        selectedSlug={selectedCity?.slug}
        basePath="/admin/orders"
        params={{ status: statusFilter ?? undefined }}
      />

      <div className="flex flex-wrap items-center gap-2">
        {filters.map((filter) => {
          const isActive = statusFilter === filter.status;
          const search = new URLSearchParams();

          if (filter.status) {
            search.set("status", filter.status);
          }

          if (selectedCity) {
            search.set("city", selectedCity.slug);
          }

          const query = search.toString();
          const href = query ? `/admin/orders?${query}` : "/admin/orders";
          const count = filter.count;

          return (
            <Link
              key={filter.label}
              href={href}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors",
                isActive
                  ? "border-brand bg-brand text-white"
                  : "border-border bg-white text-muted-foreground hover:border-brand/30 hover:text-brand"
              )}
            >
              {filter.label}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-surface text-muted-foreground"
                )}
              >
                {count}
              </span>
            </Link>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Знайдено замовлень: {orders.length}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Скасувати можна лише замовлення до початку поїздки. Завершити —
              лише поїздку в дорозі.
            </p>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              compact
              icon={SearchX}
              title="Замовлень не знайдено"
              description="Змініть фільтр або дочекайтеся нових замовлень."
            />
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border lg:hidden">
              {orders.map((order) => (
                <li key={order.id} className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <StatusBadge status={order.status} />
                    <span className="font-semibold tabular-nums">
                      {formatPrice(order.price)}
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-medium">
                    {order.fromAddr} → {order.toAddr}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {order.passenger.name} · {order.passenger.phone}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {order.city.name} · {order.tariff.name} ·{" "}
                    {formatDateTime(order.createdAt)}
                  </p>
                  {order.driver && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Водій: {order.driver.user.name} ({order.driver.plate})
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">
                      {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                        order.paymentMethod}
                    </span>
                    <AdminOrderActions
                      orderId={order.id}
                      status={order.status}
                    />
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="hidden pl-4 xl:table-cell">
                      Дата
                    </TableHead>
                    <TableHead className="pl-4 xl:pl-2">
                      Замовлення
                    </TableHead>
                    <TableHead>Маршрут</TableHead>
                    <TableHead className="hidden xl:table-cell">
                      Водій
                    </TableHead>
                    <TableHead className="text-right">Сума</TableHead>
                    <TableHead>Статус</TableHead>
                    <TableHead className="pr-4 text-right">Дії</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="hidden whitespace-nowrap pl-4 text-xs text-muted-foreground xl:table-cell">
                        {formatDateTime(order.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p className="font-medium">{order.passenger.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {order.passenger.phone}
                        </p>
                      </TableCell>
                      <TableCell className="min-w-56 max-w-72">
                        <span className="block truncate">
                          {order.fromAddr} → {order.toAddr}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {order.city.name} · {order.tariff.name}
                        </span>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap xl:table-cell">
                        {order.driver
                          ? `${order.driver.user.name} (${order.driver.plate})`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <p className="font-medium tabular-nums">
                          {formatPrice(order.price)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                            order.paymentMethod}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.status} />
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end">
                          <AdminOrderActions
                            orderId={order.id}
                            status={order.status}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
