import Link from "next/link";

import { cn } from "@/lib/utils";

export type CityFilterOption = {
  id: number;
  slug: string;
  name: string;
};

type CityFilterProps = {
  cities: CityFilterOption[];
  selectedSlug?: string;
  basePath: string;
  params?: Record<string, string | undefined>;
  label?: string;
};

export function CityFilter({
  cities,
  selectedSlug,
  basePath,
  params = {},
  label = "Місто",
}: CityFilterProps) {
  function buildHref(citySlug?: string) {
    const search = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
      if (value) {
        search.set(key, value);
      }
    }

    if (citySlug) {
      search.set("city", citySlug);
    }

    const query = search.toString();

    return query ? `${basePath}?${query}` : basePath;
  }

  const options = [
    { slug: undefined, name: "Усі міста" },
    ...cities.map((city) => ({ slug: city.slug, name: city.name })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </span>
      {options.map((option) => {
        const isActive = option.slug
          ? option.slug === selectedSlug
          : !selectedSlug;

        return (
          <Link
            key={option.slug ?? "all"}
            href={buildHref(option.slug)}
            aria-current={isActive ? "true" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors",
              isActive
                ? "border-brand bg-brand text-white shadow-[0_8px_20px_-12px_rgba(31,91,255,0.8)]"
                : "border-border bg-white text-muted-foreground hover:border-brand/30 hover:text-brand"
            )}
          >
            {option.name}
          </Link>
        );
      })}
    </div>
  );
}
