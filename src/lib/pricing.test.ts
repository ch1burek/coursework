import { describe, expect, it } from "vitest";

import { calcPrice } from "./pricing";

describe("calcPrice", () => {
  it("додає базову ціну до вартості кілометрів", () => {
    expect(calcPrice(50, 10, 5)).toBe(100);
  });

  it("повертає базову ціну, якщо відстань дорівнює нулю", () => {
    expect(calcPrice(70, 14, 0)).toBe(70);
  });

  it("округляє дробовий результат до цілого", () => {
    expect(calcPrice(50, 10, 2.55)).toBe(76);
    expect(calcPrice(50, 10, 2.54)).toBe(75);
  });

  it("округляє половину вгору", () => {
    expect(calcPrice(0, 1, 0.5)).toBe(1);
    expect(calcPrice(10, 5, 1.1)).toBe(16);
  });

  it("коректно працює з великими значеннями", () => {
    expect(calcPrice(100, 20, 123.4)).toBe(2568);
  });

  it("не змінює передані аргументи", () => {
    const basePrice = 50;
    const pricePerKm = 10;
    const distanceKm = 7.5;

    calcPrice(basePrice, pricePerKm, distanceKm);

    expect({ basePrice, pricePerKm, distanceKm }).toEqual({
      basePrice: 50,
      pricePerKm: 10,
      distanceKm: 7.5,
    });
  });
});
