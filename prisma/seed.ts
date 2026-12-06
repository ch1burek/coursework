import "dotenv/config";

import { hash } from "bcryptjs";

import { PrismaClient } from "../src/generated/prisma/client";
import type { CityStatus } from "../src/generated/prisma/enums";

const directUrl = process.env.DIRECT_URL;

if (!directUrl) {
  throw new Error("Не задано змінну середовища DIRECT_URL");
}

// Seed видаляє всі дані та створює демо-акаунти з відомими паролями,
// тому випадковий запуск у production заборонений.
if (process.env.NODE_ENV === "production" && process.env.SEED_ALLOW_PRODUCTION !== "1") {
  console.error(
    "Seed не запускається у production: він стирає дані й створює демо-акаунти.\n" +
      "Для свідомого запуску задайте SEED_ALLOW_PRODUCTION=1 (не робіть цього на публічному проді).\n" +
      "Адміністратора для продакшену створюйте командою npm run create-admin."
  );
  process.exit(1);
}

// Демо-паролі можна перевизначити, щоб не використовувати типові значення
// навіть на тестовому стенді.
const demoAdminPassword = process.env.SEED_ADMIN_PASSWORD ?? "admin123";
const demoDriverPassword = process.env.SEED_DRIVER_PASSWORD ?? "driver123";
const demoPassengerPassword =
  process.env.SEED_PASSENGER_PASSWORD ?? "passenger123";

// Seed виконується через пряме з'єднання Neon, а не через pooled URL.
const prisma = new PrismaClient({ datasourceUrl: directUrl });

type TariffSeed = {
  name: string;
  basePrice: number;
  pricePerKm: number;
};

type CitySeed = {
  slug: string;
  name: string;
  lat: number;
  lon: number;
  radiusKm: number;
  maxTripKm: number;
  status: CityStatus;
  tariffs: TariffSeed[];
};

type DriverSeed = {
  citySlug: string;
  name: string;
  phone: string;
  email: string;
  car: string;
  plate: string;
  tariffName: string;
};

type PassengerSeed = {
  citySlug: string;
  name: string;
  phone: string;
  email: string;
};

const vinnytsiaTariffs: TariffSeed[] = [
  { name: "Економ", basePrice: 50, pricePerKm: 10 },
  { name: "Комфорт", basePrice: 70, pricePerKm: 14 },
  { name: "Бізнес", basePrice: 100, pricePerKm: 20 },
];

const zhytomyrTariffs: TariffSeed[] = [
  { name: "Економ", basePrice: 45, pricePerKm: 9 },
  { name: "Комфорт", basePrice: 65, pricePerKm: 13 },
  { name: "Бізнес", basePrice: 90, pricePerKm: 18 },
];

const cities: CitySeed[] = [
  {
    slug: "vinnytsia",
    name: "Вінниця",
    lat: 49.2328,
    lon: 28.481,
    radiusKm: 15,
    maxTripKm: 50,
    status: "active",
    tariffs: vinnytsiaTariffs,
  },
  {
    slug: "zhytomyr",
    name: "Житомир",
    lat: 50.2547,
    lon: 28.6587,
    radiusKm: 12,
    maxTripKm: 40,
    status: "active",
    tariffs: zhytomyrTariffs,
  },
  {
    slug: "kyiv",
    name: "Київ",
    lat: 50.4501,
    lon: 30.5234,
    radiusKm: 15,
    maxTripKm: 50,
    status: "soon",
    tariffs: [],
  },
  {
    slug: "lviv",
    name: "Львів",
    lat: 49.8397,
    lon: 24.0297,
    radiusKm: 15,
    maxTripKm: 50,
    status: "soon",
    tariffs: [],
  },
];

const drivers: DriverSeed[] = [
  {
    citySlug: "vinnytsia",
    name: "Андрій Шевченко",
    phone: "+380 50 100 00 01",
    email: "andrii@taxi.ua",
    car: "Renault Logan",
    plate: "AB 1001 BB",
    tariffName: "Економ",
  },
  {
    citySlug: "vinnytsia",
    name: "Сергій Бондар",
    phone: "+380 50 100 00 02",
    email: "serhii@taxi.ua",
    car: "Volkswagen Passat",
    plate: "AB 1002 BB",
    tariffName: "Комфорт",
  },
  {
    citySlug: "vinnytsia",
    name: "Марія Ткаченко",
    phone: "+380 50 100 00 03",
    email: "maria@taxi.ua",
    car: "Toyota Camry",
    plate: "AB 1003 BB",
    tariffName: "Бізнес",
  },
  {
    citySlug: "zhytomyr",
    name: "Дмитро Лисенко",
    phone: "+380 50 200 00 01",
    email: "dmytro@taxi.ua",
    car: "Daewoo Lanos",
    plate: "AM 2001 BB",
    tariffName: "Економ",
  },
  {
    citySlug: "zhytomyr",
    name: "Оксана Мельник",
    phone: "+380 50 200 00 02",
    email: "oksana@taxi.ua",
    car: "Skoda Octavia",
    plate: "AM 2002 BB",
    tariffName: "Комфорт",
  },
  {
    citySlug: "zhytomyr",
    name: "Богдан Кравченко",
    phone: "+380 50 200 00 03",
    email: "bohdan@taxi.ua",
    car: "Hyundai Sonata",
    plate: "AM 2003 BB",
    tariffName: "Бізнес",
  },
];

const passengers: PassengerSeed[] = [
  {
    citySlug: "vinnytsia",
    name: "Олена Ковальчук",
    phone: "+380 67 111 11 11",
    email: "olena@taxi.ua",
  },
  {
    citySlug: "vinnytsia",
    name: "Ігор Мельник",
    phone: "+380 67 222 22 22",
    email: "ihor@taxi.ua",
  },
  {
    citySlug: "zhytomyr",
    name: "Наталія Савчук",
    phone: "+380 67 333 33 33",
    email: "nataliia@taxi.ua",
  },
  {
    citySlug: "zhytomyr",
    name: "Тарас Поліщук",
    phone: "+380 67 444 44 44",
    email: "taras@taxi.ua",
  },
];

async function main() {
  const [adminPassword, driverPassword, passengerPassword] = await Promise.all([
    hash(demoAdminPassword, 10),
    hash(demoDriverPassword, 10),
    hash(demoPassengerPassword, 10),
  ]);

  await prisma.order.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tariff.deleteMany();
  await prisma.city.deleteMany();

  const cityIds = new Map<string, number>();
  const tariffIds = new Map<string, Map<string, string>>();

  for (const city of cities) {
    const createdCity = await prisma.city.create({
      data: {
        slug: city.slug,
        name: city.name,
        lat: city.lat,
        lon: city.lon,
        radiusKm: city.radiusKm,
        maxTripKm: city.maxTripKm,
        status: city.status,
      },
    });

    cityIds.set(city.slug, createdCity.id);

    const cityTariffs = new Map<string, string>();

    for (const tariff of city.tariffs) {
      const createdTariff = await prisma.tariff.create({
        data: {
          cityId: createdCity.id,
          name: tariff.name,
          basePrice: tariff.basePrice,
          pricePerKm: tariff.pricePerKm,
        },
      });

      cityTariffs.set(tariff.name, createdTariff.id);
    }

    tariffIds.set(city.slug, cityTariffs);
  }

  await prisma.user.create({
    data: {
      name: "Адміністратор",
      phone: "+380 44 000 00 01",
      email: "admin@taxi.ua",
      passwordHash: adminPassword,
      role: "admin",
      cityId: null,
    },
  });

  for (const passenger of passengers) {
    const cityId = cityIds.get(passenger.citySlug);

    if (!cityId) {
      throw new Error(`Не знайдено місто ${passenger.citySlug}`);
    }

    await prisma.user.create({
      data: {
        name: passenger.name,
        phone: passenger.phone,
        email: passenger.email,
        passwordHash: passengerPassword,
        role: "passenger",
        cityId,
      },
    });
  }

  for (const driver of drivers) {
    const cityId = cityIds.get(driver.citySlug);
    const tariffId = tariffIds.get(driver.citySlug)?.get(driver.tariffName);

    if (!cityId || !tariffId) {
      throw new Error(
        `Не знайдено місто або тариф для водія ${driver.email}`
      );
    }

    const user = await prisma.user.create({
      data: {
        name: driver.name,
        phone: driver.phone,
        email: driver.email,
        passwordHash: driverPassword,
        role: "driver",
        cityId,
      },
    });

    await prisma.driver.create({
      data: {
        userId: user.id,
        cityId,
        car: driver.car,
        plate: driver.plate,
        tariffId,
      },
    });
  }

  console.log("Базу даних заповнено.");
  console.log(`Адмін: admin@taxi.ua / ${demoAdminPassword}`);
  console.log("Водії: andrii@taxi.ua, serhii@taxi.ua, maria@taxi.ua,");
  console.log(`       dmytro@taxi.ua, oksana@taxi.ua, bohdan@taxi.ua / ${demoDriverPassword}`);
  console.log(
    `Пасажири: olena@taxi.ua, ihor@taxi.ua, nataliia@taxi.ua, taras@taxi.ua / ${demoPassengerPassword}`
  );
  console.log(
    "Це демо-акаунти. Не використовуйте ці паролі на публічному продакшені."
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
