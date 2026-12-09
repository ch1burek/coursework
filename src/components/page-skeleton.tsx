import { Skeleton } from "@/components/ui/skeleton";

type PageSkeletonProps = {
  cards?: number;
  rows?: number;
};

export function PageSkeleton({ cards = 0, rows = 4 }: PageSkeletonProps) {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Завантаження сторінки"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-10 w-28 rounded-full" />
      </div>

      {cards > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: cards }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-border bg-white p-5"
            >
              <Skeleton className="mb-4 h-3.5 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="mt-4 h-3 w-28" />
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-white p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        <div className="flex flex-col gap-3">
          {Array.from({ length: rows }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
