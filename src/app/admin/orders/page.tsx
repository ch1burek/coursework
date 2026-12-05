import { SearchX } from "lucide-react";
import Link from "next/link";

import { CityFilter } from "@/components/city-filter";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Замовлення</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Усі замовлення сервісу та керування їхнім станом.
          </p>
        </div>
        <RefreshButton />
      </div>

      <CityFilter
        cities={cities}
        selectedSlug={selectedCity?.slug}
        basePath="/admin/orders"
        params={{ status: statusFilter ?? undefined }}
      />

      <div className="flex flex-wrap gap-2">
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

          return (
            <Link
              key={filter.label}
              href={href}
              className={cn(
                "inline-flex h-8 items-center gap-2 rounded-lg border px-2.5 text-sm transition-colors",
                isActive
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border bg-background hover:bg-muted"
              )}
            >
              {filter.label}
              <Badge
                variant="outline"
                className={cn(
                  "border-transparent",
                  isActive
                    ? "bg-primary-foreground/15 text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {filter.count}
              </Badge>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Знайдено замовлень: {orders.length}
          </CardTitle>
          <CardDescription>
            Скасувати можна лише замовлення до початку поїздки. Завершити —
            лише поїздку в дорозі.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {orders.length === 0 ? (
            <EmptyState
              compact
              icon={SearchX}
              title="Замовлень не знайдено"
              description="Змініть фільтр або дочекайтеся нових замовлень."
              className="px-4"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Дата</TableHead>
                    <TableHead>Пасажир</TableHead>
                    <TableHead>Місто</TableHead>
                    <TableHead>Маршрут</TableHead>
                    <TableHead>Тариф</TableHead>
                    <TableHead>Водій</TableHead>
                    <TableHead>Оплата</TableHead>
                    <TableHead className="text-right">Ціна</TableHead>
                    <TableHead>Статус</TableHead>
                    <TableHead className="pr-4 text-right">Дії</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="pl-4 whitespace-nowrap">
                        {formatDateTime(order.createdAt)}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{order.passenger.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {order.passenger.phone}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {order.city.name}
                      </TableCell>
                      <TableCell className="min-w-56">
                        {order.fromAddr} → {order.toAddr}
                      </TableCell>
                      <TableCell>{order.tariff.name}</TableCell>
                      <TableCell className="min-w-32">
                        {order.driver
                          ? `${order.driver.user.name} (${order.driver.plate})`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                          order.paymentMethod}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {formatPrice(order.price)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.status} />
                      </TableCell>
                      <TableCell className="pr-4">
                        <AdminOrderActions
                          orderId={order.id}
                          status={order.status}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
