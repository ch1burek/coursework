"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createCity, updateCity } from "@/app/admin/actions";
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
import { CITY_STATUSES, CITY_STATUS_LABELS } from "@/lib/cities";
import { citySchema, type CityInput } from "@/lib/validations";

export type CityFormData = CityInput & { id: number };

export function CityFormDialog({
  city,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
}: {
  city?: CityFormData;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = controlledOpen ?? internalOpen;
  const isEdit = Boolean(city);

  const initialValues: CityInput = {
    slug: city?.slug ?? "",
    name: city?.name ?? "",
    lat: city?.lat ?? 0,
    lon: city?.lon ?? 0,
    radiusKm: city?.radiusKm ?? 15,
    maxTripKm: city?.maxTripKm ?? 50,
    status: city?.status ?? "active",
  };

  const form = useForm<CityInput>({
    resolver: zodResolver(citySchema),
    defaultValues: initialValues,
  });

  const statusItems = CITY_STATUSES.map((status) => ({
    value: status,
    label: CITY_STATUS_LABELS[status],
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

  async function onSubmit(values: CityInput) {
    const result = city
      ? await updateCity({ ...values, cityId: city.id })
      : await createCity(values);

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
          {isEdit ? "Редагувати" : "Додати місто"}
        </Button>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {isEdit ? "Редагування міста" : "Нове місто"}
            </DialogTitle>
            <DialogDescription>
              Географічні межі використовуються для перевірки адрес і відстані
              поїздки.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="city-name">Назва</Label>
                <Input
                  id="city-name"
                  placeholder="Вінниця"
                  {...form.register("name")}
                />
                {form.formState.errors.name && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="city-slug">Ідентифікатор</Label>
                <Input
                  id="city-slug"
                  placeholder="vinnytsia"
                  {...form.register("slug")}
                />
                {form.formState.errors.slug && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.slug.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="city-lat">Широта</Label>
                <Input
                  id="city-lat"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  {...form.register("lat", { valueAsNumber: true })}
                />
                {form.formState.errors.lat && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.lat.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="city-lon">Довгота</Label>
                <Input
                  id="city-lon"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  {...form.register("lon", { valueAsNumber: true })}
                />
                {form.formState.errors.lon && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.lon.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="city-radius">Радіус, км</Label>
                <Input
                  id="city-radius"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  {...form.register("radiusKm", { valueAsNumber: true })}
                />
                {form.formState.errors.radiusKm && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.radiusKm.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="city-max-trip">Максимальна поїздка, км</Label>
                <Input
                  id="city-max-trip"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  {...form.register("maxTripKm", { valueAsNumber: true })}
                />
                {form.formState.errors.maxTripKm && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.maxTripKm.message}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="city-status">Статус</Label>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select
                    id="city-status"
                    items={statusItems}
                    value={field.value}
                    onValueChange={(value) =>
                      field.onChange(value ?? "active")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Оберіть статус" />
                    </SelectTrigger>
                    <SelectContent>
                      {CITY_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {CITY_STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.status && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.status.message}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                «Скоро» приховує місто з реєстрації та вимикає його водіїв.
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Скасувати
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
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
