"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createOrder, getDistance } from "@/app/passenger/actions";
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
import { calcPrice, formatPrice } from "@/lib/pricing";
import { orderSchema, type OrderInput } from "@/lib/validations";

export type TariffOption = {
  id: string;
  name: string;
  basePrice: number;
  pricePerKm: number;
};

const paymentOptions = [
  { value: "cash", label: "Готівка" },
  { value: "card", label: "Картка" },
];

export function OrderForm({
  cityId,
  cityName,
  tariffs,
}: {
  cityId: number;
  cityName: string;
  tariffs: TariffOption[];
}) {
  const router = useRouter();
  const [isCalculating, setIsCalculating] = useState(false);

  const form = useForm<OrderInput>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      cityId,
      fromAddr: "",
      toAddr: "",
      distanceKm: undefined,
      tariffId: tariffs[0]?.id ?? "",
      paymentMethod: "cash",
    },
  });

  const tariffId = useWatch({ control: form.control, name: "tariffId" });
  const distanceValue = useWatch({
    control: form.control,
    name: "distanceKm",
  });

  const distanceKm =
    typeof distanceValue === "number" && Number.isFinite(distanceValue)
      ? distanceValue
      : 0;
  const hasDistance = distanceKm > 0;

  const selectedTariff = tariffs.find((tariff) => tariff.id === tariffId);
  const price =
    selectedTariff && hasDistance
      ? calcPrice(selectedTariff.basePrice, selectedTariff.pricePerKm, distanceKm)
      : 0;

  const tariffItems = tariffs.map((tariff) => ({
    value: tariff.id,
    label: `${tariff.name} — ${formatPrice(tariff.basePrice)} + ${formatPrice(tariff.pricePerKm)}/км`,
  }));

  function resetDistance() {
    form.setValue("distanceKm", undefined, { shouldValidate: true });
  }

  async function handleCalculateDistance() {
    const isValid = await form.trigger(["fromAddr", "toAddr"]);

    if (!isValid) {
      toast.error(`Вкажіть обидві адреси в місті ${cityName}`);
      return;
    }

    const from = form.getValues("fromAddr").trim();
    const to = form.getValues("toAddr").trim();

    setIsCalculating(true);

    try {
      const result = await getDistance(from, to, form.getValues("cityId"));

      // Адреси могли змінитися, поки тривав запит — не показуємо застарілий результат.
      if (
        form.getValues("fromAddr").trim() !== from ||
        form.getValues("toAddr").trim() !== to
      ) {
        return;
      }

      if ("error" in result) {
        resetDistance();
        toast.error(result.error);
        return;
      }

      form.setValue("distanceKm", result.km, { shouldValidate: true });
      toast.success(`Відстань розраховано: ${result.km} км`);
    } catch {
      resetDistance();
      toast.error("Не вдалося розрахувати відстань. Спробуйте ще раз");
    } finally {
      setIsCalculating(false);
    }
  }

  async function onSubmit(values: OrderInput) {
    if (!hasDistance) {
      toast.error("Спочатку розрахуйте відстань");
      return;
    }

    const result = await createOrder(values);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(result.message);
    router.push("/passenger/orders");
    router.refresh();
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="fromAddr">Звідки</Label>
          <Input
            id="fromAddr"
            placeholder="вул. Соборна, 59"
            {...form.register("fromAddr", { onChange: resetDistance })}
          />
          {form.formState.errors.fromAddr && (
            <p className="text-sm text-destructive">
              {form.formState.errors.fromAddr.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="toAddr">Куди</Label>
          <Input
            id="toAddr"
            placeholder="вул. Келецька, 82"
            {...form.register("toAddr", { onChange: resetDistance })}
          />
          {form.formState.errors.toAddr && (
            <p className="text-sm text-destructive">
              {form.formState.errors.toAddr.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          Вкажіть вулицю і номер будинку в місті {cityName}, наприклад: вул.
          Соборна, 59
        </p>
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto"
          onClick={handleCalculateDistance}
          disabled={isCalculating || form.formState.isSubmitting}
        >
          {isCalculating ? "Рахуємо..." : "Розрахувати відстань"}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="distanceKm">Відстань, км</Label>
          <Input
            id="distanceKm"
            type="number"
            inputMode="decimal"
            step="0.1"
            readOnly
            disabled
            tabIndex={-1}
            aria-readonly="true"
            className="cursor-default bg-muted/50 disabled:opacity-100"
            placeholder="Розрахуйте відстань"
            {...form.register("distanceKm", { valueAsNumber: true })}
          />
          {form.formState.errors.distanceKm && (
            <p className="text-sm text-destructive">
              {form.formState.errors.distanceKm.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="tariffId">Тариф</Label>
          <Controller
            control={form.control}
            name="tariffId"
            render={({ field }) => (
              <Select
                id="tariffId"
                items={tariffItems}
                value={field.value || null}
                onValueChange={(value) => field.onChange(value ?? "")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Оберіть тариф" />
                </SelectTrigger>
                <SelectContent>
                  {tariffs.map((tariff) => (
                    <SelectItem key={tariff.id} value={tariff.id}>
                      {tariff.name} — {formatPrice(tariff.basePrice)} +{" "}
                      {formatPrice(tariff.pricePerKm)}/км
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
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="paymentMethod">Спосіб оплати</Label>
        <Controller
          control={form.control}
          name="paymentMethod"
          render={({ field }) => (
            <Select
              id="paymentMethod"
              items={paymentOptions}
              value={field.value}
              onValueChange={(value) =>
                field.onChange(value === "card" ? "card" : "cash")
              }
            >
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="Оберіть спосіб оплати" />
              </SelectTrigger>
              <SelectContent>
                {paymentOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {form.formState.errors.paymentMethod && (
          <p className="text-sm text-destructive">
            {form.formState.errors.paymentMethod.message}
          </p>
        )}
      </div>

      <div className="rounded-xl bg-muted/50 p-4 ring-1 ring-foreground/5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground">
            Орієнтовна вартість
          </span>
          <span className="font-heading text-2xl font-semibold">
            {hasDistance ? formatPrice(price) : "—"}
          </span>
        </div>
        {selectedTariff && (
          <p className="mt-1 text-xs text-muted-foreground">
            {formatPrice(selectedTariff.basePrice)} + {distanceKm || 0} км ×{" "}
            {formatPrice(selectedTariff.pricePerKm)}/км
          </p>
        )}
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full sm:w-auto"
        disabled={
          !hasDistance || isCalculating || form.formState.isSubmitting
        }
      >
        {form.formState.isSubmitting ? "Створюємо…" : "Замовити таксі"}
      </Button>
    </form>
  );
}
