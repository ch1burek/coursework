"use client";

import { CircleAlert, Home, RefreshCw } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-md rounded-xl bg-card p-6 text-center ring-1 ring-foreground/10 sm:p-8">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <CircleAlert className="size-6" />
        </div>

        <h1 className="font-heading text-xl font-semibold">
          Щось пішло не так
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Не вдалося завантажити цю сторінку. Спробуйте ще раз — можливо, це
          тимчасова помилка.
        </p>
        {error.digest && (
          <p className="mt-3 text-xs text-muted-foreground">
            Код помилки: {error.digest}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button size="lg" onClick={() => retry()}>
            <RefreshCw />
            Спробувати ще раз
          </Button>
          <Button
            variant="outline"
            size="lg"
            nativeButton={false}
            render={<Link href="/" />}
          >
            <Home />
            На головну
          </Button>
        </div>
      </div>
    </main>
  );
}
