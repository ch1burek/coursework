import { ArrowRight, MapPin, Tags } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { ACTIVE_ORDER_STATUSES } from "@/lib/orders";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/pricing";

import { OrderForm } from "./order-form";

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

export default async function PassengerPage() {
  const user = await requirePageRole("passenger");

  const profile = await db.user.findUnique({
    where: { id: user.id },
    select: {
      city: {
        select: { id: true, name: true, status: true },
      },
    },
  });

  const city = profile?.city?.status === "active" ? profile.city : null;

  const [tariffs, activeOrder] = await Promise.all([
    city
      ? db.tariff.findMany({
          where: { cityId: city.id },
          orderBy: { basePrice: "asc" },
          select: {
            id: true,
            name: true,
            basePrice: true,
            pricePerKm: true,
          },
        })
      : Promise.resolve([]),
    db.order.findFirst({
      where: {
        passengerId: user.id,
        status: { in: [...ACTIVE_ORDER_STATUSES] },
      },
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
    }),
  ]);

  if (activeOrder) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Замовлення таксі"
          description="У вас уже є активне замовлення. Дочекайтеся завершення або скасуйте його в історії поїздок."
        />

        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Активне замовлення
              </p>
              <p className="mt-1 text-lg font-semibold tracking-[-0.01em]">
                {activeOrder.city.name} · {activeOrder.tariff.name}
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

          <dl className="mt-5 grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-3">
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
                {activeOrder.paymentMethod === "card" ? "Картка" : "Готівка"}
              </dd>
            </div>
          </dl>

          {activeOrder.driver && (
            <div className="mt-5 rounded-xl bg-surface p-4 text-sm">
              <p className="text-xs text-muted-foreground">Ваш водій</p>
              <p className="mt-1 font-semibold">
                {activeOrder.driver.user.name}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {activeOrder.driver.car} · {activeOrder.driver.plate} ·{" "}
                {activeOrder.driver.user.phone}
              </p>
            </div>
          )}

          <Button
            className="mt-6 w-full sm:w-auto"
            size="lg"
            nativeButton={false}
            render={<Link href="/passenger/orders" />}
          >
            Перейти до замовлення
            <ArrowRight />
          </Button>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Замовлення таксі"
        eyebrow="Нова поїздка"
        description={
          city
            ? `Вкажіть адреси в місті ${city.name}, оберіть тариф і спосіб оплати — відстань і вартість розрахуються автоматично.`
            : "Оберіть місто у профілі, щоб замовляти поїздки."
        }
      />

      {!city ? (
        <div className="rounded-2xl border border-border bg-white p-6">
          <EmptyState
            icon={MapPin}
            title="Місто не обрано"
            description="Вкажіть місто у профілі, щоб бачити доступні тарифи та замовляти таксі."
            action={
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/passenger/profile" />}
              >
                Обрати місто
              </Button>
            }
          />
        </div>
      ) : tariffs.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white p-6">
          <EmptyState
            icon={Tags}
            title="Немає доступних тарифів"
            description="У вашому місті ще не налаштовано тарифи. Спробуйте оновити сторінку трохи пізніше."
          />
        </div>
      ) : (
        <OrderForm cityId={city.id} cityName={city.name} tariffs={tariffs} />
      )}
    </div>
  );
}
