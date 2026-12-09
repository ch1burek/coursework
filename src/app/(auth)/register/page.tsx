import { MapPin } from "lucide-react";
import { connection } from "next/server";

import { EmptyState } from "@/components/empty-state";
import { db } from "@/lib/db";

import { RegisterForm } from "./register-form";

export const metadata = { title: "Реєстрація — Таксі Сервіс" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  await connection();

  const params = await searchParams;
  const cities = await db.city.findMany({
    where: { status: "active" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });

  const requestedCity =
    typeof params.city === "string"
      ? cities.find((city) => city.slug === params.city)
      : undefined;
  const defaultCity = requestedCity ?? cities[0];

  return (
    <div className="w-full max-w-xl">
      <div className="rounded-3xl border border-border bg-white p-6 shadow-[0_28px_90px_-56px_rgba(15,27,61,0.45)] sm:p-9">
        <p className="eyebrow">Пасажирам</p>
        <h1 className="display-3 mt-3">Створення акаунта</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Зареєструйтеся, щоб замовляти поїздки, бачити вартість до підтвердження
          та стежити за статусом у реальному часі.
        </p>

        <div className="mt-7">
          {cities.length === 0 ? (
            <EmptyState
              compact
              icon={MapPin}
              title="Реєстрація тимчасово недоступна"
              description="Сервіс ще не працює в жодному місті. Спробуйте пізніше."
            />
          ) : (
            <RegisterForm cities={cities} defaultCityId={defaultCity?.id} />
          )}
        </div>
      </div>
    </div>
  );
}
