import { CarFront } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";

export default function RootLoading() {
  return (
    <div
      className="flex min-h-screen flex-col"
      aria-busy="true"
      aria-label="Завантаження сторінки"
    >
      <div className="border-b">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <CarFront className="size-5" />
            <Skeleton className="h-5 w-28" />
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
      </div>

      <div className="border-b bg-muted/30">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col gap-4">
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-12 w-full max-w-xl" />
            <Skeleton className="h-12 w-4/5 max-w-lg" />
            <Skeleton className="mt-2 h-4 w-full max-w-xl" />
            <Skeleton className="h-4 w-3/4 max-w-lg" />
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Skeleton className="h-11 w-full max-w-44" />
              <Skeleton className="h-11 w-full max-w-36" />
            </div>
          </div>
          <Skeleton className="mx-auto h-80 w-full max-w-md rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
