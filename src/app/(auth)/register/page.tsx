import { MapPin } from "lucide-react";
import Link from "next/link";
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
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-lg">
        <Link
          href="/"
          className="mb-6 block text-center font-heading text-xl font-semibold"
        >
          Таксі Сервіс
        </Link>
        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10 sm:p-8">
          <h1 className="font-heading text-2xl font-semibold">
            Реєстрація пасажира
          </h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">
            Створіть акаунт, щоб замовляти поїздки.
          </p>
          {cities.length === 0 ? (
            <EmptyState
              compact
              icon={MapPin}
              title="Реєстрація тимчасово недоступна"
              description="Сервіс ще не працює в жодному місті. Спробуйте пізніше."
            />
          ) : (
            <RegisterForm
              cities={cities}
              defaultCityId={defaultCity?.id}
            />
          )}
        </div>
      </div>
    </main>
  );
}
