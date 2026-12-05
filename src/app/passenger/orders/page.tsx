import { Route } from "lucide-react";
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
  isActiveOrderStatus,
  isCancellableOrderStatus,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import { formatPrice } from "@/lib/pricing";

import { CancelOrderButton } from "./cancel-order-button";

export default async function PassengerOrdersPage() {
  const user = await requirePageRole("passenger");

  const orders = await db.order.findMany({
    where: { passengerId: user.id },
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
  });

  const activeOrder = orders.find((order) => isActiveOrderStatus(order.status));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Мої поїздки</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Поточне замовлення та історія поїздок.
          </p>
        </div>
        <RefreshButton />
      </div>

      {activeOrder && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Поточне замовлення</CardTitle>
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
                <span className="text-muted-foreground">Місто: </span>
                {activeOrder.city.name}
              </p>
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
                {PAYMENT_METHOD_LABELS[activeOrder.paymentMethod] ??
                  activeOrder.paymentMethod}
              </p>
              {activeOrder.driver && (
                <p className="sm:col-span-2">
                  <span className="text-muted-foreground">Водій: </span>
                  {activeOrder.driver.user.name},{" "}
                  {activeOrder.driver.user.phone} · {activeOrder.driver.car} (
                  {activeOrder.driver.plate})
                </p>
              )}
            </div>

            {isCancellableOrderStatus(activeOrder.status) && (
              <div>
                <CancelOrderButton orderId={activeOrder.id} />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="mb-3 font-heading text-lg font-semibold">Історія</h2>

        {orders.length === 0 ? (
          <EmptyState
            icon={Route}
            title="Історія поїздок порожня"
            description="Ви ще не замовляли таксі. Створіть перше замовлення — це займе кілька хвилин."
            action={
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/passenger" />}
              >
                Замовити таксі
              </Button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Дата</TableHead>
                  <TableHead>Місто</TableHead>
                  <TableHead>Маршрут</TableHead>
                  <TableHead>Тариф</TableHead>
                  <TableHead>Водій</TableHead>
                  <TableHead>Оплата</TableHead>
                  <TableHead className="text-right">Ціна</TableHead>
                  <TableHead>Статус</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {order.city.name}
                    </TableCell>
                    <TableCell className="min-w-56">
                      {order.fromAddr} → {order.toAddr}
                    </TableCell>
                    <TableCell>{order.tariff.name}</TableCell>
                    <TableCell className="min-w-40">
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
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
