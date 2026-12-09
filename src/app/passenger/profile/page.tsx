import { redirect } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";

import { ProfileForm } from "./profile-form";

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "П"
  );
}

export default async function PassengerProfilePage() {
  const user = await requirePageRole("passenger");

  const [profile, cities] = await Promise.all([
    db.user.findUnique({
      where: { id: user.id },
      select: {
        name: true,
        phone: true,
        email: true,
        cityId: true,
        city: { select: { name: true, status: true } },
      },
    }),
    db.city.findMany({
      where: { status: "active" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!profile) {
    redirect("/login");
  }

  const defaultCityId =
    profile.city?.status === "active"
      ? (profile.cityId ?? cities[0]?.id ?? 0)
      : (cities[0]?.id ?? 0);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Профіль"
        description="Контактні дані, які бачить водій, і місто, у якому ви замовляєте таксі."
      />

      <section className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="flex flex-wrap items-center gap-4 border-b border-border bg-surface/60 p-5 sm:p-6">
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-soft text-base font-bold text-brand"
          >
            {initials(profile.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold tracking-[-0.01em]">
              {profile.name}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {profile.email}
            </p>
          </div>
          <span className="ml-auto rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-muted-foreground">
            {profile.city?.name ?? "Місто не обрано"}
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <ProfileForm
            cities={cities}
            defaultValues={{
              cityId: defaultCityId,
              name: profile.name,
              phone: profile.phone,
            }}
            email={profile.email}
          />
        </div>
      </section>
    </div>
  );
}
