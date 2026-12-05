import { MapPin } from "lucide-react";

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
import { CITY_STATUS_LABELS } from "@/lib/cities";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";

import { CityFormDialog } from "./city-form-dialog";
import { DeleteCityButton } from "./delete-city-button";

export default async function AdminCitiesPage() {
  await requirePageRole("admin");

  const cities = await db.city.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { tariffs: true, drivers: true, users: true, orders: true },
      },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Міста</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Міста обслуговування, їхні межі та доступність для користувачів.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton />
          <CityFormDialog />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Усього міст: {cities.length}</CardTitle>
          <CardDescription>
            Місто, яке має тарифи, водіїв, користувачів або замовлення,
            видалити неможливо. Переведення в статус «Скоро» вимикає водіїв.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {cities.length === 0 ? (
            <EmptyState
              compact
              icon={MapPin}
              title="Міст ще немає"
              description="Додайте перше місто, щоб пасажири могли реєструватися."
              className="px-4"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Місто</TableHead>
                    <TableHead>Ідентифікатор</TableHead>
                    <TableHead>Координати</TableHead>
                    <TableHead className="text-right">Радіус, км</TableHead>
                    <TableHead className="text-right">Макс. поїздка, км</TableHead>
                    <TableHead>Статус</TableHead>
                    <TableHead className="text-right">Тарифи</TableHead>
                    <TableHead className="text-right">Водії</TableHead>
                    <TableHead className="text-right">Користувачі</TableHead>
                    <TableHead className="text-right">Замовлення</TableHead>
                    <TableHead className="pr-4 text-right">Дії</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cities.map((city) => (
                    <TableRow key={city.id}>
                      <TableCell className="pl-4 font-medium whitespace-nowrap">
                        {city.name}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {city.slug}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {city.lat.toFixed(4)}, {city.lon.toFixed(4)}
                      </TableCell>
                      <TableCell className="text-right">
                        {city.radiusKm}
                      </TableCell>
                      <TableCell className="text-right">
                        {city.maxTripKm}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "border-transparent",
                            city.status === "active"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                          )}
                        >
                          {CITY_STATUS_LABELS[city.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {city._count.tariffs}
                      </TableCell>
                      <TableCell className="text-right">
                        {city._count.drivers}
                      </TableCell>
                      <TableCell className="text-right">
                        {city._count.users}
                      </TableCell>
                      <TableCell className="text-right">
                        {city._count.orders}
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end gap-2">
                          <CityFormDialog
                            city={{
                              id: city.id,
                              slug: city.slug,
                              name: city.name,
                              lat: city.lat,
                              lon: city.lon,
                              radiusKm: city.radiusKm,
                              maxTripKm: city.maxTripKm,
                              status: city.status,
                            }}
                          />
                          <DeleteCityButton
                            cityId={city.id}
                            name={city.name}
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
