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

// Місцевий відмінок для назв міст у текстах на кшталт «таксі у Вінниці».
const CITY_LOCATIVE_BY_SLUG: Record<string, string> = {
  vinnytsia: "Вінниці",
  zhytomyr: "Житомирі",
  kyiv: "Києві",
  lviv: "Львові",
  odesa: "Одесі",
  dnipro: "Дніпрі",
  kharkiv: "Харкові",
  chernihiv: "Чернігові",
  mariupol: "Маріуполі",
};

export function cityLocative(city: { slug: string; name: string }): string {
  return CITY_LOCATIVE_BY_SLUG[city.slug] ?? `місті ${city.name}`;
}
