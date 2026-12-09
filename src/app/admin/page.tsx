import type { LucideIcon } from "lucide-react";
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Inbox,
  Trophy,
  UsersRound,
} from "lucide-react";
import Link from "next/link";

import { CitySelect } from "@/components/city-select";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";
import { StatusBadge } from "@/components/status-badge";
import { requirePageRole } from "@/lib/auth";
import { cityLocative } from "@/lib/cities";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import {
  ACTIVE_ORDER_STATUSES,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import { ridesLabel } from "@/lib/plural";
import { formatPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";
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

type StatTone = "brand" | "warning" | "success" | "violet";

const TONE_CLASSES: Record<StatTone, string> = {
  brand: "bg-brand-soft text-brand",
  warning: "bg-warning-soft text-warning",
  success: "bg-success-soft text-success",
  violet: "bg-violet-soft text-violet",
};

function initials(name: string | null) {
  if (!name) {
    return "В";
  }

  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "В"
  );
}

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
    completedForDrivers,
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
    db.order.findMany({
      where: {
        status: "completed",
        driverId: { not: null },
        ...orderCityWhere,
      },
      select: { driverId: true, price: true },
    }),
  ]);

  const chartData: OrdersByDay[] = days.map((day) => {
    const nextDay = startOfDayWithOffset(day, 1, KYIV_TIME_ZONE);

    const orders = weekOrders.filter(
      (order) => order.createdAt >= day && order.createdAt < nextDay
    ).length;

    return { label: dayLabelFormatter.format(day), orders };
  });

  const weekTotal = chartData.reduce((sum, day) => sum + day.orders, 0);

  const driverTotals = new Map<string, { rides: number; revenue: number }>();

  for (const order of completedForDrivers) {
    if (!order.driverId) {
      continue;
    }

    const current = driverTotals.get(order.driverId) ?? {
      rides: 0,
      revenue: 0,
    };

    driverTotals.set(order.driverId, {
      rides: current.rides + 1,
      revenue: current.revenue + order.price,
    });
  }

  const topIds = [...driverTotals.entries()]
    .sort(
      ([, a], [, b]) => b.rides - a.rides || b.revenue - a.revenue
    )
    .slice(0, 5)
    .map(([driverId]) => driverId);

  const topDriverDetails = topIds.length
    ? await db.driver.findMany({
        where: { id: { in: topIds } },
        select: {
          id: true,
          car: true,
          plate: true,
          user: { select: { name: true } },
          city: { select: { name: true } },
        },
      })
    : [];

  const topDrivers = topIds
    .map((driverId) => {
      const detail = topDriverDetails.find(
        (driver) => driver.id === driverId
      );
      const totals = driverTotals.get(driverId);

      if (!detail || !totals) {
        return null;
      }

      return {
        id: detail.id,
        name: detail.user.name,
        car: detail.car,
        plate: detail.plate,
        city: detail.city.name,
        rides: totals.rides,
        revenue: totals.revenue,
      };
    })
    .filter((driver): driver is NonNullable<typeof driver> => driver !== null);

  const revenue = completedStats._sum.price ?? 0;
  const completedCount = completedStats._count._all;

  const stats: {
    title: string;
    value: string;
    hint: string;
    icon: LucideIcon;
    tone: StatTone;
  }[] = [
    {
      title: "Усього замовлень",
      value: totalOrders.toString(),
      hint: `У черзі: ${queuedOrders}`,
      icon: ClipboardList,
      tone: "brand",
    },
    {
      title: "Активні замовлення",
      value: activeOrders.toString(),
      hint: "Від нових до поїздки в дорозі",
      icon: Activity,
      tone: "warning",
    },
    {
      title: "Завершені поїздки",
      value: completedCount.toString(),
      hint: `Дохід: ${formatPrice(revenue)}`,
      icon: CheckCircle2,
      tone: "success",
    },
    {
      title: "Водії онлайн",
      value: `${driversOnline} / ${driversTotal}`,
      hint: `Пасажирів: ${passengers}`,
      icon: UsersRound,
      tone: "violet",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Дашборд"
        description={`Ключові показники сервісу${
          selectedCity ? ` у ${cityLocative(selectedCity)}` : ""
        } та замовлення за останні 7 днів.`}
        actions={
          <>
            <CitySelect
              cities={cities}
              selectedSlug={selectedCity?.slug}
              basePath="/admin"
            />
            <RefreshButton />
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-2xl border border-border bg-white p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
                {stat.title}
              </p>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl",
                  TONE_CLASSES[stat.tone]
                )}
              >
                <stat.icon className="size-4.5" strokeWidth={1.8} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-[-0.02em] tabular-nums">
              {stat.value}
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6 xl:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em]">
                Поїздки за 7 днів
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Кількість створених замовлень за кожен день
                {selectedCity ? ` у ${cityLocative(selectedCity)}` : ""}.
              </p>
            </div>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
              {weekTotal} за тиждень
            </span>
          </div>
          <div className="mt-4">
            <DashboardChart data={chartData} />
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-[-0.01em]">
                <Trophy className="size-4 text-brand" strokeWidth={1.8} />
                Топ водіїв
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                За кількістю завершених поїздок.
              </p>
            </div>
            <Link
              href="/admin/drivers"
              className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-brand/30 hover:text-brand"
            >
              Усі водії
            </Link>
          </div>

          {topDrivers.length === 0 ? (
            <EmptyState
              compact
              icon={Trophy}
              title="Ще немає завершених поїздок"
              description="Рейтинг водіїв з'явиться після перших виконаних замовлень."
              className="mt-4"
            />
          ) : (
            <ol className="mt-4 flex flex-col">
              {topDrivers.map((driver, index) => (
                <li
                  key={driver.id}
                  className="flex items-center gap-3 border-b border-border py-3 last:border-b-0"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      index === 0
                        ? "bg-warning-soft text-warning"
                        : "bg-surface text-muted-foreground"
                    )}
                  >
                    {index + 1}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[0.7rem] font-bold text-brand"
                  >
                    {initials(driver.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {driver.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {driver.city} · {driver.car}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums">
                      {formatPrice(driver.revenue)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {driver.rides} {ridesLabel(driver.rides)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Останні замовлення
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Шість найновіших замовлень
              {selectedCity ? ` у ${cityLocative(selectedCity)}` : ""}.
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-brand/30 hover:text-brand"
          >
            Усі замовлення
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <EmptyState
            compact
            icon={Inbox}
            title="Замовлень ще немає"
            description="Нові замовлення з'являться тут."
          />
        ) : (
          <ul className="mt-2 flex flex-col divide-y divide-border">
            {recentOrders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {order.fromAddr} → {order.toAddr}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {order.passenger.name} · {order.city.name} ·{" "}
                    {order.tariff.name} · {formatDateTime(order.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-sm font-semibold tabular-nums">
                    {formatPrice(order.price)}
                  </span>
                  <span className="hidden text-xs text-muted-foreground sm:block">
                    {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                      order.paymentMethod}
                  </span>
                  <StatusBadge status={order.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
