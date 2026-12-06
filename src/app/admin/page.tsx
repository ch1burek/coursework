import { Inbox } from "lucide-react";
import Link from "next/link";

import { CityFilter } from "@/components/city-filter";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import { StatusBadge } from "@/components/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { ACTIVE_ORDER_STATUSES, PAYMENT_METHOD_LABELS } from "@/lib/orders";
import { formatPrice } from "@/lib/pricing";
import {
  KYIV_TIME_ZONE,
  startOfDayWithOffset,
} from "@/lib/time";

import { DashboardChart, type OrdersByDay } from "./dashboard-chart";

const dayLabelFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "2-digit",
  month: "2-digit",
  timeZone: KYIV_TIME_ZONE,
});

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  await requirePageRole("admin");

  const params = await searchParams;
  const cities = await db.city.findMany({
    orderBy: { name: "asc" },
    select: { id: true, slug: true, name: true },
  });

  const selectedCity =
    typeof params.city === "string"
      ? cities.find((city) => city.slug === params.city)
      : undefined;
  const orderCityWhere = selectedCity ? { cityId: selectedCity.id } : {};

  // Дашборд рахує «день» за київським часом, інакше на Vercel (UTC)
  // замовлення після 22:00/23:00 потрапляли б у наступну добу.
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, index) =>
    startOfDayWithOffset(now, index - 6, KYIV_TIME_ZONE)
  );

  const weekStart = days[0];

  const [
    totalOrders,
    activeOrders,
    queuedOrders,
    completedStats,
    driversTotal,
    driversOnline,
    passengers,
    recentOrders,
    weekOrders,
  ] = await Promise.all([
    db.order.count({ where: orderCityWhere }),
    db.order.count({
      where: { status: { in: [...ACTIVE_ORDER_STATUSES] }, ...orderCityWhere },
    }),
    db.order.count({ where: { status: "new", ...orderCityWhere } }),
    db.order.aggregate({
      where: { status: "completed", ...orderCityWhere },
      _sum: { price: true },
      _count: { _all: true },
    }),
    db.driver.count({
      where: selectedCity ? { cityId: selectedCity.id } : undefined,
    }),
    db.driver.count({
      where: {
        isOnline: true,
        ...(selectedCity ? { cityId: selectedCity.id } : {}),
      },
    }),
    db.user.count({
      where: {
        role: "passenger",
        ...(selectedCity ? { cityId: selectedCity.id } : {}),
      },
    }),
    db.order.findMany({
      where: orderCityWhere,
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        passenger: { select: { name: true } },
        city: { select: { name: true } },
        tariff: { select: { name: true } },
      },
    }),
    db.order.findMany({
      where: { createdAt: { gte: weekStart }, ...orderCityWhere },
      select: { createdAt: true },
    }),
  ]);

  const chartData: OrdersByDay[] = days.map((day) => {
    const nextDay = startOfDayWithOffset(day, 1, KYIV_TIME_ZONE);

    const orders = weekOrders.filter(
      (order) => order.createdAt >= day && order.createdAt < nextDay
    ).length;

    return { label: dayLabelFormatter.format(day), orders };
  });

  const revenue = completedStats._sum.price ?? 0;
  const completedCount = completedStats._count._all;

  const stats = [
    {
      title: "Усього замовлень",
      value: totalOrders.toString(),
      hint: `У черзі: ${queuedOrders}`,
    },
    {
      title: "Активні замовлення",
      value: activeOrders.toString(),
      hint: "Від нових до поїздки в дорозі",
    },
    {
      title: "Завершені поїздки",
      value: completedCount.toString(),
      hint: `Дохід: ${formatPrice(revenue)}`,
    },
    {
      title: "Водії онлайн",
      value: `${driversOnline} / ${driversTotal}`,
      hint: `Пасажирів: ${passengers}`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Дашборд</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ключові показники сервісу
            {selectedCity ? ` у ${selectedCity.name}` : ""} та замовлення за
            останні 7 днів.
          </p>
        </div>
        <RefreshButton />
      </div>

      <CityFilter
        cities={cities}
        selectedSlug={selectedCity?.slug}
        basePath="/admin"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader>
              <CardDescription>{stat.title}</CardDescription>
              <CardTitle className="font-heading text-2xl">
                {stat.value}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {stat.hint}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Замовлення за 7 днів</CardTitle>
            <CardDescription>
              Кількість створених замовлень за кожен день
              {selectedCity ? ` у ${selectedCity.name}` : ""}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DashboardChart data={chartData} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Останні замовлення</CardTitle>
            <CardDescription>
              Шість найновіших замовлень
              {selectedCity ? ` у ${selectedCity.name}` : ""}.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {recentOrders.length === 0 ? (
              <EmptyState
                compact
                icon={Inbox}
                title="Замовлень ще немає"
                description="Нові замовлення з'являться тут."
              />
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col gap-1 rounded-lg border p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {order.fromAddr} → {order.toAddr}
                    </span>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{order.passenger.name}</span>
                    <span>{order.city.name}</span>
                    <span>{order.tariff.name}</span>
                    <span>{formatDateTime(order.createdAt)}</span>
                    <span>
                      {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                        order.paymentMethod}
                    </span>
                    <span className="font-medium text-foreground">
                      {formatPrice(order.price)}
                    </span>
                  </div>
                </div>
              ))
            )}
            <Link
              href="/admin/orders"
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              Переглянути всі замовлення
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
