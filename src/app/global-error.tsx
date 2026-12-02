"use client";

import { CircleAlert, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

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
        <main className="flex flex-1 items-center justify-center bg-muted/40 px-4 py-10">
          <div className="w-full max-w-md rounded-xl bg-card p-6 text-center ring-1 ring-foreground/10 sm:p-8">
            <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <CircleAlert className="size-6" />
            </div>

            <h1 className="font-heading text-xl font-semibold">
              Сервіс тимчасово недоступний
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Сталася непередбачена помилка. Оновіть сторінку або спробуйте
              пізніше.
            </p>

            <Button
              size="lg"
              className="mt-6"
              onClick={() => retry()}
            >
              <RefreshCw />
              Спробувати ще раз
            </Button>
          </div>
        </main>
      </body>
    </html>
  );
}
