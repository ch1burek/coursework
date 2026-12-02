"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createTariff, updateTariff } from "@/app/admin/actions";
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
import { tariffSchema, type TariffInput } from "@/lib/validations";

export type TariffFormData = {
  id: string;
  name: string;
  basePrice: number;
  pricePerKm: number;
};

export function TariffFormDialog({
  tariff,
}: {
  tariff?: TariffFormData;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isEdit = Boolean(tariff);

  const initialValues: TariffInput = {
    name: tariff?.name ?? "",
    basePrice: tariff?.basePrice ?? 50,
    pricePerKm: tariff?.pricePerKm ?? 10,
  };

  const form = useForm<TariffInput>({
    resolver: zodResolver(tariffSchema),
    defaultValues: initialValues,
  });

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      form.reset(initialValues);
    }

    setOpen(nextOpen);
  }

  async function onSubmit(values: TariffInput) {
    const result = tariff
      ? await updateTariff({ ...values, tariffId: tariff.id })
      : await createTariff(values);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(result.message);
    setOpen(false);
    form.reset(initialValues);
    router.refresh();
  }

  return (
    <>
      <Button size="sm" onClick={() => handleOpenChange(true)}>
        {isEdit ? "Редагувати" : "Додати тариф"}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isEdit ? "Редагування тарифу" : "Новий тариф"}
            </DialogTitle>
            <DialogDescription>
              Вартість поїздки: базова ціна + відстань × ціна за кілометр.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
            noValidate
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="tariff-name">Назва</Label>
              <Input
                id="tariff-name"
                placeholder="Економ"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="tariff-base">Базова ціна, ₴</Label>
                <Input
                  id="tariff-base"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  {...form.register("basePrice", { valueAsNumber: true })}
                />
                {form.formState.errors.basePrice && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.basePrice.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="tariff-per-km">Ціна за кілометр, ₴</Label>
                <Input
                  id="tariff-per-km"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  {...form.register("pricePerKm", { valueAsNumber: true })}
                />
                {form.formState.errors.pricePerKm && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.pricePerKm.message}
                  </p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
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
