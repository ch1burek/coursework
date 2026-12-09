"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  CarIllustration,
  carVariantForTariff,
} from "@/components/car-illustration";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { calcPrice, formatPrice } from "@/lib/pricing";

export type TariffCardData = {
  id: string;
  name: string;
  basePrice: number;
  pricePerKm: number;
};

export type CityTariffs = {
  id: number;
  slug: string;
  name: string;
  tariffs: TariffCardData[];
};

export function TariffTabs({
  cities,
  selectedSlug,
  isAuthenticated,
}: {
  cities: CityTariffs[];
  selectedSlug: string;
  isAuthenticated: boolean;
}) {
  const router = useRouter();

  function handleCityChange(value: string) {
    router.push(`/?city=${value}#tariffs`, { scroll: false });
  }

  return (
    <Tabs
      value={selectedSlug}
      onValueChange={(value) => handleCityChange(String(value))}
      className="mt-8 gap-6"
    >
      <div className="overflow-x-auto pb-1">
        <TabsList
          aria-label="Місто для перегляду тарифів"
          className="h-auto rounded-full border border-border bg-surface p-1.5 group-data-horizontal/tabs:h-auto"
        >
          {cities.map((city) => (
            <TabsTrigger
              key={city.slug}
              value={city.slug}
              className="h-10 flex-none rounded-full px-5 text-sm font-semibold text-muted-foreground data-active:bg-foreground data-active:text-background"
            >
              {city.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {cities.map((city) => (
        <TabsContent key={city.slug} value={city.slug}>
          {city.tariffs.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-white p-10 text-center">
              <p className="font-heading text-lg font-bold">
                Тарифи ще налаштовуються
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                У місті {city.name} сервіс готується до запуску. Оберіть інше
                місто або завітайте пізніше.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {city.tariffs.map((tariff) => {
                const priceFiveKm = calcPrice(
                  tariff.basePrice,
                  tariff.pricePerKm,
                  5
                );

                return (
                  <article
                    key={tariff.id}
                    className="group flex flex-col rounded-3xl border border-border bg-white p-6 transition-colors hover:border-brand/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-heading text-xl font-bold tracking-[-0.02em]">
                        {tariff.name}
                      </h3>
                      <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold whitespace-nowrap text-brand">
                        5 км ≈ {formatPrice(priceFiveKm)}
                      </span>
                    </div>

                    <CarIllustration
                      variant={carVariantForTariff(tariff.name)}
                      className="my-6 transition-transform duration-500 group-hover:-translate-y-1"
                    />

                    <dl className="mt-auto flex flex-col gap-2 text-sm">
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <dt className="text-muted-foreground">Посадка</dt>
                        <dd className="font-semibold">
                          {formatPrice(tariff.basePrice)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-muted-foreground">За кілометр</dt>
                        <dd className="font-semibold">
                          {formatPrice(tariff.pricePerKm)}
                        </dd>
                      </div>
                    </dl>

                    <Button
                      className="mt-6 w-full"
                      variant="outline"
                      nativeButton={false}
                      render={
                        <Link
                          href={
                            isAuthenticated
                              ? "/passenger"
                              : `/register?city=${city.slug}`
                          }
                        />
                      }
                    >
                      {isAuthenticated ? "Замовити поїздку" : "Обрати тариф"}
                      <ArrowRight />
                    </Button>
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}
