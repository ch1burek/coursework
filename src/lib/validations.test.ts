import { describe, expect, it } from "vitest";

import {
  citySchema,
  driverSchema,
  orderSchema,
  profileSchema,
  registerSchema,
  tariffSchema,
} from "./validations";

const registration = {
  cityId: 1,
  name: "Олена Ковальчук",
  phone: "+380 67 111 11 11",
  email: "olena@taxi.ua",
  password: "passenger123",
  confirmPassword: "passenger123",
};

describe("registerSchema", () => {
  it("приймає реєстрацію з містом", () => {
    const result = registerSchema.safeParse(registration);

    expect(result.success).toBe(true);
  });

  it("відхиляє реєстрацію без міста", () => {
    const result = registerSchema.safeParse({
      ...registration,
      cityId: undefined,
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Оберіть місто");
    }
  });

  it("відхиляє некоректний ідентифікатор міста", () => {
    const result = registerSchema.safeParse({ ...registration, cityId: 0 });

    expect(result.success).toBe(false);
  });
});

describe("profileSchema", () => {
  it("вимагає місто під час оновлення профілю", () => {
    const result = profileSchema.safeParse({
      name: "Олена Ковальчук",
      phone: "+380 67 111 11 11",
    });

    expect(result.success).toBe(false);
  });
});

describe("orderSchema", () => {
  it("вимагає місто замовлення", () => {
    const result = orderSchema.safeParse({
      fromAddr: "вул. Соборна, 59",
      toAddr: "вул. Келецька, 82",
      tariffId: "tariff-1",
      paymentMethod: "cash",
    });

    expect(result.success).toBe(false);
  });
});

const city = {
  slug: "vinnytsia",
  name: "Вінниця",
  lat: 49.2331,
  lon: 28.4682,
  radiusKm: 15,
  maxTripKm: 50,
  status: "active" as const,
};

describe("citySchema", () => {
  it("приймає коректне місто", () => {
    expect(citySchema.safeParse(city).success).toBe(true);
  });

  it("відхиляє некоректний ідентифікатор", () => {
    expect(citySchema.safeParse({ ...city, slug: "Вінниця" }).success).toBe(
      false
    );
  });

  it("відхиляє поїздку, коротшу за радіус міста", () => {
    const result = citySchema.safeParse({ ...city, radiusKm: 30, maxTripKm: 20 });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Максимальна поїздка не може бути коротшою за радіус міста"
      );
    }
  });
});

describe("admin city-aware schemas", () => {
  it("вимагає місто для тарифу", () => {
    const result = tariffSchema.safeParse({
      name: "Економ",
      basePrice: 50,
      pricePerKm: 10,
    });

    expect(result.success).toBe(false);
  });

  it("вимагає місто для водія", () => {
    const result = driverSchema.safeParse({
      name: "Андрій",
      phone: "+380 67 222 22 22",
      email: "andrii@taxi.ua",
      password: "driver123",
      car: "Renault Logan",
      plate: "AA 1234 BB",
      tariffId: "tariff-1",
    });

    expect(result.success).toBe(false);
  });
});
