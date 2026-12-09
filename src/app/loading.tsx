import { CarFront } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";

export default function RootLoading() {
  return (
    <div
      className="flex min-h-svh flex-col bg-background"
      aria-busy="true"
      aria-label="Завантаження сторінки"
    >
      <header className="border-b border-border">
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-brand">
            <CarFront className="size-5" />
            <Skeleton className="h-5 w-32" />
          </div>
          <div className="hidden items-center gap-6 lg:flex">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-4 w-20" />
            ))}
          </div>
          <Skeleton className="h-9 w-24 rounded-full lg:hidden" />
        </div>
      </header>

      <section className="container-page grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-64 max-w-full rounded-full" />
          <Skeleton className="mt-2 h-14 w-full max-w-xl" />
          <Skeleton className="h-14 w-4/5 max-w-lg" />
          <Skeleton className="mt-2 h-4 w-full max-w-xl" />
          <Skeleton className="h-4 w-3/4 max-w-lg" />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Skeleton className="h-12 w-full max-w-44 rounded-full" />
            <Skeleton className="h-12 w-full max-w-36 rounded-full" />
          </div>
          <div className="mt-3 flex flex-wrap gap-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-4 w-32" />
            ))}
          </div>
        </div>
        <Skeleton className="mx-auto aspect-4/3 w-full max-w-lg rounded-3xl" />
      </section>

      <section className="border-y border-border bg-white">
        <div className="container-page grid grid-cols-2 gap-8 py-10 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-3">
              <Skeleton className="h-10 w-24" />
              <Skeleton className="h-4 w-32 max-w-full" />
            </div>
          ))}
        </div>
      </section>

      <section className="container-page grid gap-5 py-16 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-3xl border border-border bg-white p-7"
          >
            <Skeleton className="size-12 rounded-2xl" />
            <Skeleton className="mt-6 h-5 w-40" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-4/5" />
          </div>
        ))}
      </section>
    </div>
  );
}
