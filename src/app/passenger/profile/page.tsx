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

  const profile = await db.user.findUnique({
    where: { id: user.id },
    select: { name: true, phone: true, email: true },
  });

  if (!profile) {
    redirect("/login");
  }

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
            Ім&apos;я та телефон бачить призначений водій.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            defaultValues={{ name: profile.name, phone: profile.phone }}
            email={profile.email}
          />
        </CardContent>
      </Card>
    </div>
  );
}
