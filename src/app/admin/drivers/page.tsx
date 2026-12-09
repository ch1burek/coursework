import { UserRound } from "lucide-react";

import { CityFilter } from "@/components/city-filter";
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
import { db } from "@/lib/db";
import { DRIVER_STATE_LABELS } from "@/lib/orders";
import { cn } from "@/lib/utils";

import { DriverFormDialog } from "./driver-form-dialog";
import { DriverRowActions } from "./driver-row-actions";

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "В"
  );
}

function DriverStateBadges({
  isOnline,
  status,
}: {
  isOnline: boolean;
  status: "free" | "busy";
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge
        variant="outline"
        className={cn(
          "gap-1.5 border-transparent px-2.5 py-1",
          isOnline
            ? "bg-success-soft text-success"
            : "bg-surface text-muted-foreground"
        )}
      >
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full bg-current"
        />
        {isOnline ? "Онлайн" : "Офлайн"}
      </Badge>
      <Badge
        variant="outline"
        className={cn(
          "border-transparent px-2.5 py-1",
          status === "busy"
            ? "bg-warning-soft text-warning"
            : "bg-muted text-muted-foreground"
        )}
      >
        {DRIVER_STATE_LABELS[status] ?? status}
      </Badge>
    </div>
  );
}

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
      <PageHeader
        title="Водії"
        description="Облікові записи водіїв, автомобілі та тарифи."
        actions={
          <>
            <RefreshButton />
            <DriverFormDialog
              cities={cities}
              tariffs={tariffs}
              defaultCityId={selectedCity?.id}
            />
          </>
        }
      />

      <CityFilter
        cities={cities}
        selectedSlug={selectedCity?.slug}
        basePath="/admin/drivers"
      />

      <section className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Усі водії
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Видалення водія з активним замовленням заблоковане.
            </p>
          </div>
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            Водіїв: {drivers.length}
          </span>
        </div>

        {drivers.length === 0 ? (
          <div className="p-5 sm:p-6">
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
            />
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border lg:hidden">
              {drivers.map((driver) => (
                <li key={driver.id} className="p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[0.7rem] font-bold text-brand"
                    >
                      {initials(driver.user.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {driver.user.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {driver.user.email}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2">
                    <DriverStateBadges
                      isOnline={driver.isOnline}
                      status={driver.status}
                    />
                  </div>

                  <p className="mt-3 text-sm">
                    {driver.car} · {driver.plate}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {driver.city.name} · тариф {driver.tariff.name} ·{" "}
                    {driver.user.phone}
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">
                      Завершених поїздок: {driver._count.orders}
                    </span>
                    <DriverRowActions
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
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Водій</TableHead>
                    <TableHead className="hidden xl:table-cell">
                      Телефон
                    </TableHead>
                    <TableHead>Автомобіль</TableHead>
                    <TableHead>Місто</TableHead>
                    <TableHead className="hidden xl:table-cell">
                      Тариф
                    </TableHead>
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
                      <TableCell className="hidden whitespace-nowrap xl:table-cell">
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
                      <TableCell className="hidden xl:table-cell">
                        {driver.tariff.name}
                      </TableCell>
                      <TableCell>
                        <DriverStateBadges
                          isOnline={driver.isOnline}
                          status={driver.status}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        {driver._count.orders}
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end">
                          <DriverRowActions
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
