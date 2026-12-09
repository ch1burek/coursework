"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Banknote,
  Calculator,
  CarFront,
  CreditCard,
  Route,
} from "lucide-react";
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
import { cn } from "@/lib/utils";
import { orderSchema, type OrderInput } from "@/lib/validations";

export type TariffOption = {
  id: string;
  name: string;
  basePrice: number;
  pricePerKm: number;
};

const paymentOptions = [
  { value: "cash", label: "Готівка", icon: Banknote },
  { value: "card", label: "Картка", icon: CreditCard },
] as const;

function RoutePoint({
  letter,
  label,
  value,
}: {
  letter: string;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand"
      >
        {letter}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">
          {value.trim() || "Не вказано"}
        </p>
      </div>
    </div>
  );
}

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
  const paymentMethod = useWatch({
    control: form.control,
    name: "paymentMethod",
  });
  const fromAddr = useWatch({ control: form.control, name: "fromAddr" });
  const toAddr = useWatch({ control: form.control, name: "toAddr" });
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
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start"
      noValidate
    >
      <div className="flex flex-col gap-6">
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Маршрут
            </h2>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
              {cityName}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="fromAddr" className="text-muted-foreground">
                Звідки
              </Label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand"
                >
                  А
                </span>
                <Input
                  id="fromAddr"
                  className="h-11 pl-11"
                  placeholder="вул. Соборна, 59"
                  {...form.register("fromAddr", { onChange: resetDistance })}
                />
              </div>
              {form.formState.errors.fromAddr && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.fromAddr.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="toAddr" className="text-muted-foreground">
                Куди
              </Label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand"
                >
                  Б
                </span>
                <Input
                  id="toAddr"
                  className="h-11 pl-11"
                  placeholder="вул. Келецька, 82"
                  {...form.register("toAddr", { onChange: resetDistance })}
                />
              </div>
              {form.formState.errors.toAddr && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.toAddr.message}
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCalculateDistance}
              disabled={isCalculating || form.formState.isSubmitting}
            >
              <Calculator />
              {isCalculating ? "Рахуємо…" : "Розрахувати відстань"}
            </Button>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Вкажіть вулицю й номер будинку в місті {cityName}, наприклад: вул.
              Соборна, 59
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            Деталі поїздки
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="distanceKm" className="text-muted-foreground">
                Відстань, км
              </Label>
              <Input
                id="distanceKm"
                type="number"
                inputMode="decimal"
                step="0.1"
                readOnly
                tabIndex={-1}
                aria-readonly="true"
                className="h-11 cursor-default bg-surface"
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
              <Label htmlFor="tariffId" className="text-muted-foreground">
                Тариф
              </Label>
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
                    <SelectTrigger className="h-11 w-full">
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

          <div className="mt-5 flex flex-col gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              Спосіб оплати
            </span>
            <Controller
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <div className="grid gap-3 sm:grid-cols-2">
                  {paymentOptions.map((option) => {
                    const isActive = field.value === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => field.onChange(option.value)}
                        aria-pressed={isActive}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border p-3 text-left text-sm font-medium transition-colors",
                          isActive
                            ? "border-brand bg-brand-soft text-brand"
                            : "border-border bg-white text-muted-foreground hover:border-brand/30 hover:text-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-lg",
                            isActive
                              ? "bg-white text-brand"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          <option.icon className="size-4.5" />
                        </span>
                        {option.label}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "ml-auto size-4 shrink-0 rounded-full border",
                            isActive
                              ? "border-[5px] border-brand"
                              : "border-border"
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            />
            {form.formState.errors.paymentMethod && (
              <p className="text-sm text-destructive">
                {form.formState.errors.paymentMethod.message}
              </p>
            )}
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-24">
        <div className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Route className="size-4 text-brand" strokeWidth={1.8} />
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Ваша поїздка
            </h2>
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <RoutePoint letter="А" label="Звідки" value={fromAddr} />
            <div
              aria-hidden="true"
              className="ml-2.5 h-4 border-l border-dashed border-border"
            />
            <RoutePoint letter="Б" label="Куди" value={toAddr} />
          </div>

          <dl className="mt-5 flex flex-col gap-2.5 border-t border-border pt-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Відстань</dt>
              <dd className="font-medium">
                {hasDistance ? `${distanceKm} км` : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Тариф</dt>
              <dd className="font-medium">{selectedTariff?.name ?? "—"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Оплата</dt>
              <dd className="font-medium">
                {paymentMethod === "card" ? "Картка" : "Готівка"}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex items-end justify-between gap-4 rounded-xl bg-surface p-4">
            <span className="text-sm text-muted-foreground">
              Орієнтовна вартість
            </span>
            <span className="text-2xl font-bold tracking-[-0.02em] tabular-nums">
              {hasDistance ? formatPrice(price) : "—"}
            </span>
          </div>

          {selectedTariff && hasDistance && (
            <p className="mt-2 text-right text-xs text-muted-foreground">
              {formatPrice(selectedTariff.basePrice)} + {distanceKm} км ×{" "}
              {formatPrice(selectedTariff.pricePerKm)}/км
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            className="mt-5 w-full"
            disabled={
              !hasDistance || isCalculating || form.formState.isSubmitting
            }
          >
            <CarFront />
            {form.formState.isSubmitting ? "Створюємо…" : "Замовити таксі"}
          </Button>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
            Вартість фіксується до підтвердження, оплата — водієві після
            поїздки.
          </p>
        </div>
      </aside>
    </form>
  );
}
