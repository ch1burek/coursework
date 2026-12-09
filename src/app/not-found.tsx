import { ArrowRight, CarFront, Home } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BrandLink } from "@/components/brand-link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Сторінку не знайдено — Таксі Сервіс",
};

export default function NotFound() {
  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-surface px-5 py-12">
      <div
        aria-hidden="true"
        className="soft-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(60%_55%_at_50%_40%,black,transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[42rem] -translate-x-1/2 rounded-full bg-brand-soft blur-3xl"
      />

      <div className="relative z-10 w-full max-w-lg">
        <div className="flex justify-center">
          <BrandLink />
        </div>

        <div className="mt-8 rounded-3xl border border-border bg-white p-7 text-center shadow-[0_28px_90px_-56px_rgba(15,27,61,0.45)] sm:p-10">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <CarFront className="size-7" strokeWidth={1.8} />
          </div>

          <p className="eyebrow mt-6">Помилка 404</p>
          <h1 className="display-3 mt-3">Сторінку не знайдено</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Можливо, адресу змінено або сторінка більше не існує. Поверніться на
            головну — там тарифи, географія сервісу та відповіді на запитання.
          </p>

          <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/" />}
            >
              <Home />
              На головну
            </Button>
            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={<Link href="/#tariffs" />}
            >
              <ArrowRight />
              До тарифів
            </Button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Потрібен кабінет?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand transition-colors hover:text-brand/80"
          >
            Увійти
          </Link>
        </p>
      </div>
    </main>
  );
}
