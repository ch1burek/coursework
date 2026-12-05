import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requirePageRole } from "@/lib/auth";
import { db } from "@/lib/db";

import { ProfileForm } from "./profile-form";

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
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Профіль</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ваші контактні дані для зв&apos;язку з водієм.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Особисті дані</CardTitle>
          <CardDescription>
            Ім&apos;я, телефон і місто, у якому ви замовляєте таксі.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            cities={cities}
            defaultValues={{
              cityId: defaultCityId,
              name: profile.name,
              phone: profile.phone,
            }}
            email={profile.email}
          />
        </CardContent>
      </Card>
    </div>
  );
}
