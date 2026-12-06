import type { City } from "@/generated/prisma/client";
import { getOptionalEnv } from "@/lib/env";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const OSRM_URL = "https://router.project-osrm.org/route/v1/driving";
// Nominatim вимагає, щоб User-Agent ідентифікував застосунок і контакт.
// Задайте NOMINATIM_USER_AGENT у форматі
// "taxi-coursework/1.0 (+https://your-domain; mailto:you@example.com)".
const USER_AGENT =
  getOptionalEnv("NOMINATIM_USER_AGENT") ?? "taxi-coursework/1.0";
const FETCH_TIMEOUT_MS = 8000;
const EARTH_RADIUS_KM = 6371;

export type Coordinates = {
  lat: number;
  lon: number;
};

export type DistanceCity = Pick<City, "name" | "lat" | "lon" | "radiusKm">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Пряма відстань між двома точками за формулою гаверсинуса.
 */
export function haversineKm(a: Coordinates, b: Coordinates): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const deltaLat = toRadians(b.lat - a.lat);
  const deltaLon = toRadians(b.lon - a.lon);

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/**
 * Геокодує адресу в межах міста через Nominatim.
 * Повертає null, якщо адресу не знайдено або вона поза містом.
 */
export async function geocode(
  address: string,
  city: DistanceCity
): Promise<Coordinates | null> {
  const query = address.trim();

  if (query.length === 0) {
    return null;
  }

  try {
    const url = new URL(NOMINATIM_URL);
    url.searchParams.set("q", `${query}, ${city.name}`);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "ua");
    url.searchParams.set("accept-language", "uk");

    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const data: unknown = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      return null;
    }

    const results: unknown[] = data;
    const first: unknown = results[0];

    if (!isRecord(first)) {
      return null;
    }

    const lat = typeof first.lat === "string" ? Number(first.lat) : Number.NaN;
    const lon = typeof first.lon === "string" ? Number(first.lon) : Number.NaN;

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return null;
    }

    const point: Coordinates = { lat, lon };
    const cityCenter: Coordinates = { lat: city.lat, lon: city.lon };

    if (haversineKm(cityCenter, point) > city.radiusKm) {
      return null;
    }

    return point;
  } catch {
    return null;
  }
}

/**
 * Відстань по дорогах через OSRM.
 * Якщо сервіс недоступний, використовує пряму відстань із коефіцієнтом 1.3.
 */
export async function routeDistanceKm(
  a: Coordinates,
  b: Coordinates
): Promise<number> {
  const fallback = () => Math.round(haversineKm(a, b) * 1.3 * 10) / 10;

  try {
    const url = new URL(
      `${OSRM_URL}/${a.lon},${a.lat};${b.lon},${b.lat}`
    );
    url.searchParams.set("overview", "false");

    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return fallback();
    }

    const data: unknown = await response.json();

    if (!isRecord(data) || data.code !== "Ok" || !Array.isArray(data.routes)) {
      return fallback();
    }

    const routes: unknown[] = data.routes;
    const route: unknown = routes[0];

    if (
      !isRecord(route) ||
      typeof route.distance !== "number" ||
      !Number.isFinite(route.distance)
    ) {
      return fallback();
    }

    return Math.round((route.distance / 1000) * 10) / 10;
  } catch {
    return fallback();
  }
}

/**
 * Геокодує обидві адреси послідовно (Nominatim обмежує частоту запитів)
 * і повертає відстань по дорогах у кілометрах.
 */
export async function calcDistance(
  from: string,
  to: string,
  city: DistanceCity
): Promise<number | null> {
  const fromPoint = await geocode(from, city);

  if (!fromPoint) {
    return null;
  }

  const toPoint = await geocode(to, city);

  if (!toPoint) {
    return null;
  }

  return routeDistanceKm(fromPoint, toPoint);
}
