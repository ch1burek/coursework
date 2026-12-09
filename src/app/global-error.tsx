"use client";

import { CircleAlert, Home, RefreshCw } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import "./globals.css";

export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="uk" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>Помилка — Таксі Сервіс</title>
        <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-surface px-5 py-12">
          <div
            aria-hidden="true"
            className="soft-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(60%_55%_at_50%_40%,black,transparent)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[42rem] -translate-x-1/2 rounded-full bg-brand-soft blur-3xl"
          />

          <div className="relative z-10 w-full max-w-lg rounded-3xl border border-border bg-white p-7 text-center shadow-[0_28px_90px_-56px_rgba(15,27,61,0.45)] sm:p-10">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
              <CircleAlert className="size-7" strokeWidth={1.8} />
            </div>

            <p className="eyebrow mt-6">Помилка</p>
            <h1 className="display-3 mt-3">Сервіс тимчасово недоступний</h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Сталася непередбачена помилка. Оновіть сторінку або спробуйте
              пізніше.
            </p>

            <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button size="lg" onClick={() => retry()}>
                <RefreshCw />
                Спробувати ще раз
              </Button>
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" })
                )}
              >
                <Home />
                На головну
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
