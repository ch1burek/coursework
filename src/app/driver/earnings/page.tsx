import { CircleAlert, Wallet } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import {
  Card,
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
import { PAYMENT_METHOD_LABELS } from "@/lib/orders";
import { formatPrice } from "@/lib/pricing";

export default async function DriverEarningsPage() {
  const user = await requirePageRole("driver");

  const driver = await db.driver.findUnique({
    where: { userId: user.id },
    select: { id: true },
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

  const completedOrders = await db.order.findMany({
    where: { driverId: driver.id, status: "completed" },
    orderBy: { completedAt: "desc" },
    include: {
      passenger: { select: { name: true } },
      tariff: { select: { name: true } },
    },
  });

  const total = completedOrders.reduce((sum, order) => sum + order.price, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Заробіток</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Завершені поїздки та загальна сума.
          </p>
        </div>
        <RefreshButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Загальна сума</CardDescription>
            <CardTitle className="font-heading text-2xl">
              {formatPrice(total)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Завершених поїздок</CardDescription>
            <CardTitle className="font-heading text-2xl">
              {completedOrders.length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {completedOrders.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Завершених поїздок ще немає"
          description="Тут з'являться виконані замовлення та суми заробітку."
        />
      ) : (
        <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Маршрут</TableHead>
                <TableHead>Пасажир</TableHead>
                <TableHead>Тариф</TableHead>
                <TableHead>Відстань</TableHead>
                <TableHead>Оплата</TableHead>
                <TableHead className="text-right">Сума</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {completedOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="whitespace-nowrap">
                    {formatDateTime(order.completedAt ?? order.createdAt)}
                  </TableCell>
                  <TableCell className="min-w-56">
                    {order.fromAddr} → {order.toAddr}
                  </TableCell>
                  <TableCell>{order.passenger.name}</TableCell>
                  <TableCell>{order.tariff.name}</TableCell>
                  <TableCell>{order.distanceKm} км</TableCell>
                  <TableCell>
                    {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                      order.paymentMethod}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatPrice(order.price)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
