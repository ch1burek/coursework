import {
  Banknote,
  CarFront,
  CircleAlert,
  CreditCard,
  Info,
  Phone,
  Power,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, type OrderStatus } from "@/lib/orders";
import { formatPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";

import { OnlineToggle } from "./online-toggle";
import { OrderStatusButton } from "./order-status-button";

const NEXT_STEP_HINTS: Partial<Record<OrderStatus, string>> = {
  assigned:
    "Вирушайте до пасажира. Коли будете на місці, позначте прибуття.",
  arrived: "Пасажир уже чекає. Розпочніть поїздку, коли він сяде в авто.",
  in_progress: "Прямуйте до пункту Б. Після прибуття завершіть поїздку.",
};

function initials(name: string | null) {
  if (!name) {
    return "П";
  }

  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "П"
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

export default async function DriverPage() {
  const user = await requirePageRole("driver");

  const driver = await db.driver.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      car: true,
      plate: true,
      isOnline: true,
      status: true,
      cityId: true,
      tariffId: true,
      city: { select: { name: true } },
      tariff: { select: { name: true } },
    },
  });

  if (!driver) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Поточна поїздка"
          description="Кабінет водія"
        />
        <EmptyState
          icon={CircleAlert}
          title="Профіль водія не знайдено"
          description="Зверніться до адміністратора, щоб відновити доступ до кабінету."
        />
      </div>
    );
  }

  const [currentOrder, queuedCount] = await Promise.all([
    db.order.findFirst({
      where: {
        driverId: driver.id,
        status: { in: ["assigned", "arrived", "in_progress"] },
      },
      orderBy: { createdAt: "asc" },
      include: {
        passenger: { select: { name: true, phone: true } },
        tariff: { select: { name: true } },
      },
    }),
    db.order.count({
      where: {
        status: "new",
        cityId: driver.cityId,
        tariffId: driver.tariffId,
      },
    }),
  ]);

  const paymentLabel =
    PAYMENT_METHOD_LABELS[currentOrder?.paymentMethod ?? "cash"];
  const PaymentIcon =
    currentOrder?.paymentMethod === "card" ? CreditCard : Banknote;
  const nextStepHint = currentOrder
    ? (NEXT_STEP_HINTS[currentOrder.status] ??
      "Оновіть статус замовлення, коли будете готові.")
    : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Поточна поїздка"
        description={`${driver.city.name} · ${driver.car} · ${driver.plate} · тариф ${driver.tariff.name}`}
        actions={<RefreshButton />}
      />

      <section
        className={cn(
          "rounded-2xl border p-5 transition-colors sm:p-6",
          driver.isOnline
            ? "border-brand/20 bg-brand-soft/70"
            : "border-border bg-white"
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-2xl",
                driver.isOnline
                  ? "bg-brand text-white"
                  : "bg-surface text-muted-foreground"
              )}
            >
              <Power className="size-6" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                Статус водія
              </p>
              <p className="mt-0.5 text-xl font-bold tracking-[-0.01em] sm:text-2xl">
                {driver.isOnline ? "Ви онлайн" : "Ви офлайн"}
              </p>
              <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
                {driver.isOnline
                  ? driver.status === "busy"
                    ? "Виконуєте поточне замовлення. Нові надійдуть після завершення."
                    : "Готові приймати замовлення свого тарифу в цьому місті."
                  : "Увімкніть онлайн, щоб отримувати замовлення свого тарифу."}
              </p>
            </div>
          </div>

          <div className="ml-auto flex w-full shrink-0 items-center self-start pr-1 sm:w-auto">
            <OnlineToggle
              isOnline={driver.isOnline}
              className="w-full sm:w-auto"
            />
          </div>
        </div>

        {queuedCount > 0 && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-brand/15 bg-white/80 p-3.5 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-brand" />
            <p className="leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">
                У черзі вашого тарифу: {queuedCount}.
              </span>{" "}
              {driver.isOnline
                ? driver.status === "busy"
                  ? "Завершіть поточну поїздку, щоб отримати наступне."
                  : "Нове замовлення може надійти найближчим часом."
                : "Увімкніть онлайн, щоб отримати замовлення з черги."}
            </p>
          </div>
        )}
      </section>

      {currentOrder ? (
        <section className="overflow-hidden rounded-2xl border border-border bg-white">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5 sm:p-6">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-[0.14em] text-brand uppercase">
                Поточне замовлення
              </p>
              <p className="mt-1 text-lg font-semibold tracking-[-0.01em]">
                {currentOrder.fromAddr} → {currentOrder.toAddr}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Створено {formatDateTime(currentOrder.createdAt)}
              </p>
            </div>
            <StatusBadge status={currentOrder.status} />
          </div>

          <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <div className="min-w-0">
              <div className="flex flex-col gap-2">
                <RoutePoint
                  letter="А"
                  label="Звідки"
                  value={currentOrder.fromAddr}
                />
                <div
                  aria-hidden="true"
                  className="ml-2.5 h-4 border-l border-dashed border-border"
                />
                <RoutePoint
                  letter="Б"
                  label="Куди"
                  value={currentOrder.toAddr}
                />
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-5 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Відстань</dt>
                  <dd className="mt-1 font-semibold">
                    {currentOrder.distanceKm} км
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Вартість</dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {formatPrice(currentOrder.price)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Оплата</dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-semibold">
                    <PaymentIcon
                      className="size-4 text-muted-foreground"
                      strokeWidth={1.8}
                    />
                    {paymentLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Тариф</dt>
                  <dd className="mt-1 font-semibold">
                    {currentOrder.tariff.name}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-brand"
                  >
                    {initials(currentOrder.passenger.name)}
                  </span>
                  <div className="min-w-0 text-sm">
                    <p className="text-xs text-muted-foreground">Пасажир</p>
                    <p className="truncate font-semibold">
                      {currentOrder.passenger.name}
                    </p>
                  </div>
                </div>
                {currentOrder.passenger.phone && (
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={
                      <a href={`tel:${currentOrder.passenger.phone}`} />
                    }
                  >
                    <Phone />
                    {currentOrder.passenger.phone}
                  </Button>
                )}
              </div>
            </div>

            <aside className="rounded-xl border border-brand/15 bg-brand-soft/60 p-4">
              <p className="text-xs font-semibold tracking-[0.14em] text-brand uppercase">
                Наступний крок
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {nextStepHint}
              </p>
              <OrderStatusButton
                orderId={currentOrder.id}
                status={currentOrder.status}
                className="mt-4 w-full"
              />
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Статус оновиться одразу після натискання.
              </p>
            </aside>
          </div>
        </section>
      ) : (
        <EmptyState
          icon={CarFront}
          title="Активних замовлень немає"
          description={
            driver.isOnline
              ? "Ви онлайн — очікуйте на нове замовлення. Воно з'явиться тут автоматично."
              : "Увімкніть онлайн, щоб отримувати замовлення свого тарифу."
          }
        />
      )}
    </div>
  );
}
