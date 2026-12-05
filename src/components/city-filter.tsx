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
      <span className="text-sm text-muted-foreground">{label}:</span>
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
              "inline-flex h-8 items-center rounded-lg border px-2.5 text-sm transition-colors",
              isActive
                ? "border-transparent bg-primary text-primary-foreground"
                : "border-border bg-background hover:bg-muted"
            )}
          >
            {option.name}
          </Link>
        );
      })}
    </div>
  );
}
