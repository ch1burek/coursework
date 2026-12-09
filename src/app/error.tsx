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
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-surface px-5 py-12">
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
        <h1 className="display-3 mt-3">Щось пішло не так</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Не вдалося завантажити цю сторінку. Спробуйте ще раз — можливо, це
          тимчасова помилка.
        </p>

        {error.digest && (
          <p className="mt-4 inline-flex rounded-full bg-surface px-3 py-1 text-xs text-muted-foreground">
            Код помилки: {error.digest}
          </p>
        )}

        <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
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
