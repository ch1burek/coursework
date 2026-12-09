"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createDriver, updateDriver } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CityOption } from "@/lib/cities";
import {
  driverUpdateSchema,
  type DriverUpdateInput,
} from "@/lib/validations";

export type TariffOption = { id: string; name: string; cityId: number };

export type DriverFormData = {
  id: string;
  cityId: number;
  name: string;
  phone: string;
  email: string;
  car: string;
  plate: string;
  tariffId: string;
};

type DriverFormDialogProps = {
  cities: CityOption[];
  tariffs: TariffOption[];
  driver?: DriverFormData;
  defaultCityId?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
};

export function DriverFormDialog({
  cities,
  tariffs,
  driver,
  defaultCityId,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
}: DriverFormDialogProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = controlledOpen ?? internalOpen;
  const isEdit = Boolean(driver);

  const initialCityId = driver?.cityId ?? defaultCityId ?? cities[0]?.id ?? 0;
  const initialValues: DriverUpdateInput = {
    cityId: initialCityId,
    name: driver?.name ?? "",
    phone: driver?.phone ?? "",
    email: driver?.email ?? "",
    password: "",
    car: driver?.car ?? "",
    plate: driver?.plate ?? "",
    tariffId:
      driver?.tariffId ??
      tariffs.find((tariff) => tariff.cityId === initialCityId)?.id ??
      "",
  };

  const form = useForm<DriverUpdateInput>({
    resolver: zodResolver(driverUpdateSchema),
    defaultValues: initialValues,
  });

  const selectedCityId = useWatch({ control: form.control, name: "cityId" });
  const cityTariffs = tariffs.filter(
    (tariff) => tariff.cityId === selectedCityId
  );

  const cityItems = cities.map((city) => ({
    value: String(city.id),
    label: city.name,
  }));

  const tariffItems = cityTariffs.map((tariff) => ({
    value: tariff.id,
    label: tariff.name,
  }));

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      form.reset(initialValues);
    }

    controlledOnOpenChange?.(nextOpen);

    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
  }

  async function onSubmit(values: DriverUpdateInput) {
    if (!driver && (!values.password || values.password.length < 6)) {
      form.setError("password", {
        message: "Пароль має містити щонайменше 6 символів",
      });
      return;
    }

    const result = driver
      ? await updateDriver({ ...values, driverId: driver.id })
      : await createDriver({ ...values, password: values.password ?? "" });

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(result.message);
    handleOpenChange(false);
    form.reset(initialValues);
    router.refresh();
  }

  return (
    <>
      {!hideTrigger && (
        <Button size="sm" onClick={() => handleOpenChange(true)}>
          {isEdit ? "Редагувати" : "Додати водія"}
        </Button>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {isEdit ? "Редагування водія" : "Новий водій"}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Оновіть контактні дані, місто, автомобіль або тариф."
                : "Створіть обліковий запис водія. Входити він буде за поштою та паролем."}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="driver-name">Ім&apos;я</Label>
                <Input
                  id="driver-name"
                  autoComplete="name"
                  {...form.register("name")}
                />
                {form.formState.errors.name && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="driver-phone">Телефон</Label>
                <Input
                  id="driver-phone"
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="driver-email">Електронна пошта</Label>
                <Input
                  id="driver-email"
                  type="email"
                  autoComplete="email"
                  {...form.register("email")}
                />
                {form.formState.errors.email && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="driver-password">Пароль</Label>
                <Input
                  id="driver-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={
                    isEdit ? "Залиште порожнім, щоб не змінювати" : "Мінімум 6 символів"
                  }
                  {...form.register("password")}
                />
                {form.formState.errors.password && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="driver-car">Автомобіль</Label>
                <Input
                  id="driver-car"
                  placeholder="Renault Logan"
                  {...form.register("car")}
                />
                {form.formState.errors.car && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.car.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="driver-plate">Державний номер</Label>
                <Input
                  id="driver-plate"
                  placeholder="AA 1234 BB"
                  {...form.register("plate")}
                />
                {form.formState.errors.plate && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.plate.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="driver-city">Місто</Label>
                <Controller
                  control={form.control}
                  name="cityId"
                  render={({ field }) => (
                    <Select
                      id="driver-city"
                      items={cityItems}
                      value={field.value > 0 ? String(field.value) : null}
                      onValueChange={(value) => {
                        const nextCityId = Number(value);
                        field.onChange(nextCityId);

                        const currentTariff = tariffs.find(
                          (tariff) => tariff.id === form.getValues("tariffId")
                        );

                        if (!currentTariff || currentTariff.cityId !== nextCityId) {
                          form.setValue(
                            "tariffId",
                            tariffs.find(
                              (tariff) => tariff.cityId === nextCityId
                            )?.id ?? "",
                            { shouldValidate: true }
                          );
                        }
                      }}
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
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="driver-tariff">Тариф</Label>
                <Controller
                  control={form.control}
                  name="tariffId"
                  render={({ field }) => (
                    <Select
                      id="driver-tariff"
                      items={tariffItems}
                      value={field.value || null}
                      onValueChange={(value) => field.onChange(value ?? "")}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Оберіть тариф" />
                      </SelectTrigger>
                      <SelectContent>
                        {cityTariffs.map((tariff) => (
                          <SelectItem key={tariff.id} value={tariff.id}>
                            {tariff.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {form.formState.errors.tariffId && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.tariffId.message}
                  </p>
                )}
                {cityTariffs.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    У цьому місті ще немає тарифів. Спочатку додайте тариф.
                  </p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Скасувати
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting || cityTariffs.length === 0}
              >
                {form.formState.isSubmitting
                  ? "Зберігаємо…"
                  : isEdit
                    ? "Зберегти"
                    : "Створити"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
