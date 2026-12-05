"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateProfile } from "@/app/passenger/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { profileSchema, type ProfileInput } from "@/lib/validations";

export type CityOption = { id: number; name: string };

type ProfileFormProps = {
  cities: CityOption[];
  defaultValues: ProfileInput;
  email: string;
};

export function ProfileForm({
  cities,
  defaultValues,
  email,
}: ProfileFormProps) {
  const router = useRouter();
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues,
  });

  const cityItems = cities.map((city) => ({
    value: String(city.id),
    label: city.name,
  }));

  async function onSubmit(values: ProfileInput) {
    const result = await updateProfile(values);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(result.message);
    form.reset(values);
    router.refresh();
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-city">Місто</Label>
        <Controller
          control={form.control}
          name="cityId"
          render={({ field }) => (
            <Select
              id="profile-city"
              items={cityItems}
              value={field.value > 0 ? String(field.value) : null}
              onValueChange={(value) => field.onChange(Number(value))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Оберіть місто" />
              </SelectTrigger>
              <SelectContent>
                {cities.map((city) => (
                  <SelectItem key={city.id} value={String(city.id)}>
                    {city.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {form.formState.errors.cityId && (
          <p className="text-sm text-destructive">
            {form.formState.errors.cityId.message}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Замовляти таксі можна лише в обраному місті.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Ім&apos;я</Label>
        <Input id="name" autoComplete="name" {...form.register("name")} />
        {form.formState.errors.name && (
          <p className="text-sm text-destructive">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Телефон</Label>
        <Input
          id="phone"
          type="tel"
          autoComplete="tel"
          {...form.register("phone")}
        />
        {form.formState.errors.phone && (
          <p className="text-sm text-destructive">
            {form.formState.errors.phone.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Електронна пошта</Label>
        <Input id="email" type="email" value={email} disabled />
        <p className="text-xs text-muted-foreground">
          Електронну пошту змінити неможливо.
        </p>
      </div>

      <Button
        type="submit"
        className="w-fit"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? "Зберігаємо…" : "Зберегти"}
      </Button>
    </form>
  );
}
