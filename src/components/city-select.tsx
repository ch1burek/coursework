"use client";

import { MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import type { CityFilterOption } from "@/components/city-filter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type CitySelectProps = {
  cities: CityFilterOption[];
  selectedSlug?: string;
  basePath: string;
  className?: string;
};

export function CitySelect({
  cities,
  selectedSlug,
  basePath,
  className,
}: CitySelectProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const items = [
    { value: "all", label: "Усі міста" },
    ...cities.map((city) => ({ value: city.slug, label: city.name })),
  ];

  function handleChange(value: string | null) {
    const nextValue = value ?? "all";

    startTransition(() => {
      router.push(
        nextValue === "all"
          ? basePath
          : `${basePath}?city=${encodeURIComponent(nextValue)}`
      );
    });
  }

  return (
    <div className={cn("min-w-40", className)}>
      <Select
        items={items}
        value={selectedSlug ?? "all"}
        onValueChange={handleChange}
      >
        <SelectTrigger
          aria-label="Фільтр за містом"
          className="h-9 w-full rounded-full bg-white shadow-none"
        >
          <MapPin className="size-4 text-muted-foreground" />
          <SelectValue placeholder="Усі міста" />
        </SelectTrigger>
        <SelectContent align="end">
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isPending && <span className="sr-only">Оновлюємо фільтр</span>}
    </div>
  );
}
