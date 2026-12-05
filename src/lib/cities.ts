import type { CityStatus } from "@/generated/prisma/enums";

export type CityOption = { id: number; name: string };

export const CITY_STATUSES = [
  "active",
  "soon",
] as const satisfies readonly CityStatus[];

export const CITY_STATUS_LABELS: Record<CityStatus, string> = {
  active: "Активне",
  soon: "Скоро",
};

export function isCityStatus(value: string): value is CityStatus {
  return (CITY_STATUSES as readonly string[]).includes(value);
}
