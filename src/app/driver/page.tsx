import { CarFront, CircleAlert } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/pricing";
import { PAYMENT_METHOD_LABELS } from "@/lib/orders";

import { OnlineToggle } from "./online-toggle";
import { OrderStatusButton } from "./order-status-button";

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
      <EmptyState
        icon={CircleAlert}
        title="Профіль водія не знайдено"
        description="Зверніться до адміністратора, щоб відновити доступ до кабінету."
      />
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Поточна поїздка</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {driver.city.name} · {driver.car} · {driver.plate} · тариф{" "}
            {driver.tariff.name}
          </p>
        </div>
        <RefreshButton />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Статус водія</CardTitle>
              <CardDescription>
                Увімкніть онлайн, щоб отримувати замовлення свого тарифу в місті{" "}
                {driver.city.name}.
              </CardDescription>
            </div>
            <OnlineToggle isOnline={driver.isOnline} />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <p className="text-muted-foreground">
            {driver.isOnline
              ? driver.status === "busy"
                ? "Ви виконуєте замовлення."
                : "Ви онлайн і готові до нових замовлень."
              : "Ви офлайн. Нові замовлення не надходять."}
          </p>
          {queuedCount > 0 && (
            <p className="text-amber-700 dark:text-amber-400">
              У черзі вашого тарифу в місті {driver.city.name}: {queuedCount}.
              Натисніть «Оновити» або перемкніть онлайн, щоб отримати
              замовлення.
            </p>
          )}
        </CardContent>
      </Card>

      {currentOrder ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Замовлення</CardTitle>
                <CardDescription>
                  {currentOrder.fromAddr} → {currentOrder.toAddr}
                </CardDescription>
              </div>
              <StatusBadge status={currentOrder.status} />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
            <div className="grid gap-2 sm:grid-cols-2">
              <p>
                <span className="text-muted-foreground">Пасажир: </span>
                {currentOrder.passenger.name}
              </p>
              <p>
                <span className="text-muted-foreground">Телефон: </span>
                <a
                  href={`tel:${currentOrder.passenger.phone}`}
                  className="underline underline-offset-4"
                >
                  {currentOrder.passenger.phone}
                </a>
              </p>
              <p>
                <span className="text-muted-foreground">Відстань: </span>
                {currentOrder.distanceKm} км
              </p>
              <p>
                <span className="text-muted-foreground">Вартість: </span>
                {formatPrice(currentOrder.price)}
              </p>
              <p>
                <span className="text-muted-foreground">Оплата: </span>
                {PAYMENT_METHOD_LABELS[currentOrder.paymentMethod] ??
                  currentOrder.paymentMethod}
              </p>
              <p>
                <span className="text-muted-foreground">Тариф: </span>
                {currentOrder.tariff.name}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <OrderStatusButton
                orderId={currentOrder.id}
                status={currentOrder.status}
              />
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<Link href="/driver/earnings" />}
              >
                Заробіток
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={CarFront}
          title="Активних замовлень немає"
          description={
            driver.isOnline
              ? "Очікуйте на нове замовлення — воно з'явиться автоматично."
              : "Увімкніть онлайн, щоб отримувати замовлення свого тарифу."
          }
        />
      )}
    </div>
  );
}
