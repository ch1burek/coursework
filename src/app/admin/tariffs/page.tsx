import { Tags } from "lucide-react";

import { CityFilter } from "@/components/city-filter";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";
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
import { formatPrice } from "@/lib/pricing";

import { TariffFormDialog } from "./tariff-form-dialog";
import { TariffRowActions } from "./tariff-row-actions";

export default async function AdminTariffsPage({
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

  const tariffs = await db.tariff.findMany({
    where: selectedCity ? { cityId: selectedCity.id } : undefined,
    orderBy: [{ city: { name: "asc" } }, { basePrice: "asc" }],
    include: {
      city: { select: { id: true, name: true } },
      _count: { select: { drivers: true, orders: true } },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Тарифи"
        description="Базова ціна та вартість кілометра для розрахунку поїздки."
        actions={
          <>
            <RefreshButton />
            <TariffFormDialog
              cities={cities}
              defaultCityId={selectedCity?.id}
            />
          </>
        }
      />

      <CityFilter
        cities={cities}
        selectedSlug={selectedCity?.slug}
        basePath="/admin/tariffs"
      />

      <section className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Усі тарифи
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Тариф, який використовується водіями або замовленнями, видалити
              неможливо.
            </p>
          </div>
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            Тарифів: {tariffs.length}
          </span>
        </div>

        {tariffs.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              compact
              icon={Tags}
              title={
                selectedCity
                  ? `У місті ${selectedCity.name} тарифів немає`
                  : "Тарифів ще немає"
              }
              description={
                selectedCity
                  ? "Додайте тариф для цього міста, щоб пасажири могли замовляти поїздки."
                  : "Додайте перший тариф, щоб пасажири могли замовляти поїздки."
              }
            />
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border lg:hidden">
              {tariffs.map((tariff) => (
                <li key={tariff.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{tariff.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {tariff.city.name}
                      </p>
                    </div>
                    <TariffRowActions
                      cities={cities}
                      tariff={{
                        id: tariff.id,
                        cityId: tariff.cityId,
                        name: tariff.name,
                        basePrice: tariff.basePrice,
                        pricePerKm: tariff.pricePerKm,
                      }}
                    />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Базова ціна</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums">
                        {formatPrice(tariff.basePrice)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        За кілометр
                      </dt>
                      <dd className="mt-0.5 font-semibold tabular-nums">
                        {formatPrice(tariff.pricePerKm)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Водіїв</dt>
                      <dd className="mt-0.5 font-medium">
                        {tariff._count.drivers}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Замовлень</dt>
                      <dd className="mt-0.5 font-medium">
                        {tariff._count.orders}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>

            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Місто</TableHead>
                    <TableHead>Назва</TableHead>
                    <TableHead className="text-right">Базова ціна</TableHead>
                    <TableHead className="text-right">За кілометр</TableHead>
                    <TableHead className="text-right">Водіїв</TableHead>
                    <TableHead className="text-right">Замовлень</TableHead>
                    <TableHead className="pr-4 text-right">Дії</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tariffs.map((tariff) => (
                    <TableRow key={tariff.id}>
                      <TableCell className="pl-4 whitespace-nowrap">
                        {tariff.city.name}
                      </TableCell>
                      <TableCell className="font-medium">
                        {tariff.name}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums">
                        {formatPrice(tariff.basePrice)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums">
                        {formatPrice(tariff.pricePerKm)}
                      </TableCell>
                      <TableCell className="text-right">
                        {tariff._count.drivers}
                      </TableCell>
                      <TableCell className="text-right">
                        {tariff._count.orders}
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end">
                          <TariffRowActions
                            cities={cities}
                            tariff={{
                              id: tariff.id,
                              cityId: tariff.cityId,
                              name: tariff.name,
                              basePrice: tariff.basePrice,
                              pricePerKm: tariff.pricePerKm,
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
