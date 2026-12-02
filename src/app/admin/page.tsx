import { Inbox } from "lucide-react";
import Link from "next/link";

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

import { DashboardChart, type OrdersByDay } from "./dashboard-chart";

const dayLabelFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "2-digit",
  month: "2-digit",
});

export default async function AdminPage() {
  await requirePageRole("admin");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (6 - index));
    return day;
  });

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
    db.order.count(),
    db.order.count({ where: { status: { in: [...ACTIVE_ORDER_STATUSES] } } }),
    db.order.count({ where: { status: "new" } }),
    db.order.aggregate({
      where: { status: "completed" },
      _sum: { price: true },
      _count: { _all: true },
    }),
    db.driver.count(),
    db.driver.count({ where: { isOnline: true } }),
    db.user.count({ where: { role: "passenger" } }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        passenger: { select: { name: true } },
        tariff: { select: { name: true } },
      },
    }),
    db.order.findMany({
      where: { createdAt: { gte: weekStart } },
      select: { createdAt: true },
    }),
  ]);

  const chartData: OrdersByDay[] = days.map((day) => {
    const nextDay = new Date(day);
    nextDay.setDate(day.getDate() + 1);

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
            Ключові показники сервісу та замовлення за останні 7 днів.
          </p>
        </div>
        <RefreshButton />
      </div>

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
              Кількість створених замовлень за кожен день.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DashboardChart data={chartData} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Останні замовлення</CardTitle>
            <CardDescription>Шість найновіших замовлень.</CardDescription>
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
