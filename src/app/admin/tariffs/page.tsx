import { Tags } from "lucide-react";

import { CityFilter } from "@/components/city-filter";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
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
import { formatPrice } from "@/lib/pricing";

import { DeleteTariffButton } from "./delete-tariff-button";
import { TariffFormDialog } from "./tariff-form-dialog";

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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Тарифи</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Базова ціна та вартість кілометра для розрахунку поїздки.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton />
          <TariffFormDialog
            cities={cities}
            defaultCityId={selectedCity?.id}
          />
        </div>
      </div>

      <CityFilter
        cities={cities}
        selectedSlug={selectedCity?.slug}
        basePath="/admin/tariffs"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Усього тарифів: {tariffs.length}</CardTitle>
          <CardDescription>
            Тариф, який використовується водіями або замовленнями, видалити
            неможливо.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {tariffs.length === 0 ? (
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
              className="px-4"
            />
          ) : (
            <div className="overflow-x-auto">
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
                      <TableCell className="text-right whitespace-nowrap">
                        {formatPrice(tariff.basePrice)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {formatPrice(tariff.pricePerKm)}
                      </TableCell>
                      <TableCell className="text-right">
                        {tariff._count.drivers}
                      </TableCell>
                      <TableCell className="text-right">
                        {tariff._count.orders}
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end gap-2">
                          <TariffFormDialog
                            cities={cities}
                            tariff={{
                              id: tariff.id,
                              cityId: tariff.cityId,
                              name: tariff.name,
                              basePrice: tariff.basePrice,
                              pricePerKm: tariff.pricePerKm,
                            }}
                          />
                          <DeleteTariffButton
                            tariffId={tariff.id}
                            name={tariff.name}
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
