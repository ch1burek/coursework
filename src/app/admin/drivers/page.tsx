import { UserRound } from "lucide-react";

import { CityFilter } from "@/components/city-filter";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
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
import { DRIVER_STATE_LABELS } from "@/lib/orders";

import { DeleteDriverButton } from "./delete-driver-button";
import { DriverFormDialog } from "./driver-form-dialog";

export default async function AdminDriversPage({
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

  const [drivers, tariffs] = await Promise.all([
    db.driver.findMany({
      where: selectedCity ? { cityId: selectedCity.id } : undefined,
      orderBy: { user: { name: "asc" } },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        city: { select: { id: true, name: true } },
        tariff: { select: { id: true, name: true } },
        _count: {
          select: { orders: { where: { status: "completed" } } },
        },
      },
    }),
    db.tariff.findMany({
      orderBy: [{ city: { name: "asc" } }, { name: "asc" }],
      select: { id: true, name: true, cityId: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Водії</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Облікові записи водіїв, автомобілі та тарифи.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton />
          <DriverFormDialog
            cities={cities}
            tariffs={tariffs}
            defaultCityId={selectedCity?.id}
          />
        </div>
      </div>

      <CityFilter
        cities={cities}
        selectedSlug={selectedCity?.slug}
        basePath="/admin/drivers"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Усього водіїв: {drivers.length}</CardTitle>
          <CardDescription>
            Видалення водія з активним замовленням заблоковане.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {drivers.length === 0 ? (
            <EmptyState
              compact
              icon={UserRound}
              title={
                selectedCity
                  ? `У місті ${selectedCity.name} водіїв немає`
                  : "Водіїв ще немає"
              }
              description={
                selectedCity
                  ? "Додайте водія для цього міста, щоб він міг отримувати замовлення."
                  : "Додайте першого водія, щоб він міг отримувати замовлення."
              }
              className="px-4"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Водій</TableHead>
                    <TableHead>Телефон</TableHead>
                    <TableHead>Автомобіль</TableHead>
                    <TableHead>Місто</TableHead>
                    <TableHead>Тариф</TableHead>
                    <TableHead>Стан</TableHead>
                    <TableHead className="text-right">Поїздок</TableHead>
                    <TableHead className="pr-4 text-right">Дії</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drivers.map((driver) => (
                    <TableRow key={driver.id}>
                      <TableCell className="pl-4">
                        <p className="font-medium">{driver.user.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {driver.user.email}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {driver.user.phone}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p>{driver.car}</p>
                        <p className="text-xs text-muted-foreground">
                          {driver.plate}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {driver.city.name}
                      </TableCell>
                      <TableCell>{driver.tariff.name}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={
                              driver.isOnline
                                ? "border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                                : "border-transparent bg-muted text-muted-foreground"
                            }
                          >
                            {driver.isOnline ? "Онлайн" : "Офлайн"}
                          </Badge>
                          <Badge variant="outline">
                            {DRIVER_STATE_LABELS[driver.status] ?? driver.status}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {driver._count.orders}
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end gap-2">
                          <DriverFormDialog
                            cities={cities}
                            tariffs={tariffs}
                            driver={{
                              id: driver.id,
                              cityId: driver.city.id,
                              name: driver.user.name,
                              phone: driver.user.phone,
                              email: driver.user.email,
                              car: driver.car,
                              plate: driver.plate,
                              tariffId: driver.tariffId,
                            }}
                          />
                          <DeleteDriverButton
                            driverId={driver.id}
                            name={driver.user.name}
                          />
                        </div>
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
