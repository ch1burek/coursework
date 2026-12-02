"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createOrder } from "@/app/passenger/actions";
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

export function OrderForm({ tariffs }: { tariffs: TariffOption[] }) {
  const router = useRouter();

  const form = useForm<OrderInput>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      fromAddr: "",
      toAddr: "",
      distanceKm: 5,
      tariffId: tariffs[0]?.id ?? "",
      paymentMethod: "cash",
    },
  });

  const tariffId = useWatch({ control: form.control, name: "tariffId" });
  const distanceKm = useWatch({ control: form.control, name: "distanceKm" });

  const selectedTariff = tariffs.find((tariff) => tariff.id === tariffId);
  const safeDistance = Number.isFinite(distanceKm) ? distanceKm : 0;
  const price =
    selectedTariff && safeDistance > 0
      ? calcPrice(
          selectedTariff.basePrice,
          selectedTariff.pricePerKm,
          safeDistance
        )
      : 0;

  const tariffItems = tariffs.map((tariff) => ({
    value: tariff.id,
    label: `${tariff.name} — ${formatPrice(tariff.basePrice)} + ${formatPrice(tariff.pricePerKm)}/км`,
  }));

  async function onSubmit(values: OrderInput) {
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
            placeholder="вул. Хрещатик, 1"
            {...form.register("fromAddr")}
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
            placeholder="вул. Шевченка, 10"
            {...form.register("toAddr")}
          />
          {form.formState.errors.toAddr && (
            <p className="text-sm text-destructive">
              {form.formState.errors.toAddr.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="distanceKm">Відстань, км</Label>
          <Input
            id="distanceKm"
            type="number"
            inputMode="decimal"
            min="0.1"
            step="0.1"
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
            {formatPrice(price)}
          </span>
        </div>
        {selectedTariff && (
          <p className="mt-1 text-xs text-muted-foreground">
            {formatPrice(selectedTariff.basePrice)} + {safeDistance || 0} км ×{" "}
            {formatPrice(selectedTariff.pricePerKm)}/км
          </p>
        )}
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full sm:w-auto"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? "Створюємо…" : "Замовити таксі"}
      </Button>
    </form>
  );
}
