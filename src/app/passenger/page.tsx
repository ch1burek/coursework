import { MapPin, Tags } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ACTIVE_ORDER_STATUSES } from "@/lib/orders";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/pricing";

import { OrderForm } from "./order-form";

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
        <div>
          <h1 className="font-heading text-2xl font-semibold">Замовлення таксі</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            У вас вже є активне замовлення.
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Активне замовлення</CardTitle>
                <CardDescription>
                  {activeOrder.fromAddr} → {activeOrder.toAddr}
                </CardDescription>
              </div>
              <StatusBadge status={activeOrder.status} />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="grid gap-2 sm:grid-cols-2">
              <p>
                <span className="text-muted-foreground">Тариф: </span>
                {activeOrder.tariff.name}
              </p>
              <p>
                <span className="text-muted-foreground">Вартість: </span>
                {formatPrice(activeOrder.price)}
              </p>
              <p>
                <span className="text-muted-foreground">Відстань: </span>
                {activeOrder.distanceKm} км
              </p>
              <p>
                <span className="text-muted-foreground">Оплата: </span>
                {activeOrder.paymentMethod === "card" ? "Картка" : "Готівка"}
              </p>
            </div>

            {activeOrder.driver && (
              <p>
                <span className="text-muted-foreground">Водій: </span>
                {activeOrder.driver.user.name}, {activeOrder.driver.car} (
                {activeOrder.driver.plate})
              </p>
            )}

            <Button
              variant="outline"
              size="sm"
              className="w-fit"
              nativeButton={false}
              render={<Link href="/passenger/orders" />}
            >
              Перейти до замовлення
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Замовлення таксі</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {city
            ? `Вкажіть адреси в місті ${city.name}, оберіть тариф і спосіб оплати — відстань і вартість розрахуються автоматично.`
            : "Оберіть місто у профілі, щоб замовляти поїздки."}
        </p>
      </div>

      <Card>
        <CardContent>
          {!city ? (
            <EmptyState
              compact
              icon={MapPin}
              title="Місто не обрано"
              description="Вкажіть місто у профілі, щоб бачити доступні тарифи та замовляти таксі."
              action={
                <Button
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/passenger/profile" />}
                >
                  Обрати місто
                </Button>
              }
            />
          ) : tariffs.length === 0 ? (
            <EmptyState
              compact
              icon={Tags}
              title="Немає доступних тарифів"
              description="Спробуйте оновити сторінку трохи пізніше."
            />
          ) : (
            <OrderForm
              cityId={city.id}
              cityName={city.name}
              tariffs={tariffs}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
