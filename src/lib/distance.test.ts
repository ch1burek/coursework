import { describe, expect, it } from "vitest";

import { haversineKm } from "./distance";

const CITY_CENTER = { lat: 49.2328, lon: 28.481 };

describe("haversineKm", () => {
  it("визначає відстань між двома точками у Вінниці", () => {
    const km = haversineKm(CITY_CENTER, { lat: 49.2431, lon: 28.469 });

    expect(km).toBeGreaterThan(1.1);
    expect(km).toBeLessThan(1.7);
  });

  it("повертає 0 для точки самої себе", () => {
    expect(haversineKm(CITY_CENTER, { ...CITY_CENTER })).toBe(0);
  });
});
