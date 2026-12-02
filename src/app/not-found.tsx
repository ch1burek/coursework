import { CarFront, Home, LogIn } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Сторінку не знайдено — Таксі Сервіс",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-md text-center">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 font-heading text-xl font-semibold"
        >
          <CarFront className="size-5" />
          Таксі Сервіс
        </Link>

        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10 sm:p-8">
          <p className="font-heading text-6xl font-semibold tracking-tight">
            404
          </p>
          <h1 className="mt-2 font-heading text-xl font-semibold">
            Сторінку не знайдено
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Можливо, адресу змінено або сторінка більше не існує.
          </p>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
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
              render={<Link href="/login" />}
            >
              <LogIn />
              До входу
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
