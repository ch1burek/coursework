import { MapPin } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";
import { Badge } from "@/components/ui/badge";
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
import type { CityStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

import { CityFormDialog } from "./city-form-dialog";
import { CityRowActions } from "./city-row-actions";

function CityStatusBadge({ status }: { status: CityStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 border-transparent px-2.5 py-1",
        status === "active"
          ? "bg-success-soft text-success"
          : "bg-warning-soft text-warning"
      )}
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-current"
      />
      {CITY_STATUS_LABELS[status]}
    </Badge>
  );
}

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
      <PageHeader
        title="Міста"
        description="Міста обслуговування, їхні межі та доступність для користувачів."
        actions={
          <>
            <RefreshButton />
            <CityFormDialog />
          </>
        }
      />

      <section className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Усі міста
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Місто, яке має тарифи, водіїв, користувачів або замовлення,
              видалити неможливо. Статус «Скоро» вимикає водіїв.
            </p>
          </div>
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            Міст: {cities.length}
          </span>
        </div>

        {cities.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              compact
              icon={MapPin}
              title="Міст ще немає"
              description="Додайте перше місто, щоб пасажири могли реєструватися."
            />
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border lg:hidden">
              {cities.map((city) => (
                <li key={city.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{city.name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {city.slug} · {city.lat.toFixed(4)},{" "}
                        {city.lon.toFixed(4)}
                      </p>
                    </div>
                    <CityStatusBadge status={city.status} />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Радіус</dt>
                      <dd className="mt-0.5 font-medium">{city.radiusKm} км</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Макс. поїздка
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {city.maxTripKm} км
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Тарифи / водії
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {city._count.tariffs} / {city._count.drivers}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Користувачі / замовлення
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {city._count.users} / {city._count.orders}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex justify-end">
                    <CityRowActions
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
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Місто</TableHead>
                    <TableHead className="hidden xl:table-cell">
                      Координати
                    </TableHead>
                    <TableHead className="hidden text-right xl:table-cell">
                      Радіус, км
                    </TableHead>
                    <TableHead className="hidden text-right xl:table-cell">
                      Макс. поїздка, км
                    </TableHead>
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
                      <TableCell className="pl-4 whitespace-nowrap">
                        <p className="font-medium">{city.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {city.slug}
                        </p>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-muted-foreground xl:table-cell">
                        {city.lat.toFixed(4)}, {city.lon.toFixed(4)}
                      </TableCell>
                      <TableCell className="hidden text-right xl:table-cell">
                        {city.radiusKm}
                      </TableCell>
                      <TableCell className="hidden text-right xl:table-cell">
                        {city.maxTripKm}
                      </TableCell>
                      <TableCell>
                        <CityStatusBadge status={city.status} />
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
                        <div className="flex justify-end">
                          <CityRowActions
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
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
