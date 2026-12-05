import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Вкажіть коректну електронну пошту"),
  password: z.string().min(6, "Пароль має містити щонайменше 6 символів"),
});

export const registerSchema = z
  .object({
    cityId: z
      .number({ error: "Оберіть місто" })
      .int("Оберіть місто")
      .positive("Оберіть місто"),
    name: z.string().trim().min(2, "Вкажіть ім'я"),
    phone: z.string().trim().min(7, "Вкажіть номер телефону"),
    email: z.email("Вкажіть коректну електронну пошту"),
    password: z.string().min(6, "Пароль має містити щонайменше 6 символів"),
    confirmPassword: z.string().min(6, "Підтвердіть пароль"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Паролі не збігаються",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  cityId: z
    .number({ error: "Оберіть місто" })
    .int("Оберіть місто")
    .positive("Оберіть місто"),
  name: z.string().trim().min(2, "Вкажіть ім'я"),
  phone: z.string().trim().min(7, "Вкажіть номер телефону"),
});

export const distanceSchema = z.object({
  cityId: z
    .number({ error: "Оберіть місто" })
    .int("Оберіть місто")
    .positive("Оберіть місто"),
  from: z.string().trim().min(3, "Вкажіть адресу відправлення"),
  to: z.string().trim().min(3, "Вкажіть адресу призначення"),
});

export const orderSchema = z.object({
  cityId: z
    .number({ error: "Оберіть місто" })
    .int("Оберіть місто")
    .positive("Оберіть місто"),
  fromAddr: z.string().trim().min(3, "Вкажіть адресу відправлення"),
  toAddr: z.string().trim().min(3, "Вкажіть адресу призначення"),
  // Відстань завжди перераховується на сервері, клієнтське значення не є довіреним.
  distanceKm: z.number().optional(),
  tariffId: z.string().min(1, "Оберіть тариф"),
  paymentMethod: z.enum(["cash", "card"], {
    message: "Оберіть спосіб оплати",
  }),
});

const cityIdSchema = z
  .number({ error: "Оберіть місто" })
  .int("Оберіть місто")
  .positive("Оберіть місто");

const cityFields = {
  slug: z
    .string()
    .trim()
    .min(2, "Вкажіть ідентифікатор міста")
    .max(40, "Ідентифікатор занадто довгий")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Використовуйте латинські літери, цифри та дефіси"
    ),
  name: z
    .string()
    .trim()
    .min(2, "Вкажіть назву міста")
    .max(60, "Назва занадто довга"),
  lat: z
    .number({ error: "Вкажіть широту" })
    .min(-90, "Широта має бути від -90 до 90")
    .max(90, "Широта має бути від -90 до 90"),
  lon: z
    .number({ error: "Вкажіть довготу" })
    .min(-180, "Довгота має бути від -180 до 180")
    .max(180, "Довгота має бути від -180 до 180"),
  radiusKm: z
    .number({ error: "Вкажіть радіус міста" })
    .positive("Радіус має бути більшим за нуль")
    .max(200, "Радіус занадто великий"),
  maxTripKm: z
    .number({ error: "Вкажіть максимальну довжину поїздки" })
    .positive("Максимальна довжина має бути більшою за нуль")
    .max(500, "Максимальна довжина занадто велика"),
  status: z.enum(["active", "soon"], {
    message: "Оберіть статус міста",
  }),
} as const;

function validateCityTripLength(data: { radiusKm: number; maxTripKm: number }) {
  return data.maxTripKm >= data.radiusKm;
}

const cityTripLengthMessage =
  "Максимальна поїздка не може бути коротшою за радіус міста";

export const citySchema = z.object(cityFields).refine(validateCityTripLength, {
  message: cityTripLengthMessage,
  path: ["maxTripKm"],
});

export const cityUpdateSchema = z
  .object({ cityId: z.number().int().positive(), ...cityFields })
  .refine(validateCityTripLength, {
    message: cityTripLengthMessage,
    path: ["maxTripKm"],
  });

export const driverSchema = z.object({
  cityId: cityIdSchema,
  name: z.string().trim().min(2, "Вкажіть ім'я"),
  phone: z.string().trim().min(7, "Вкажіть номер телефону"),
  email: z.email("Вкажіть коректну електронну пошту"),
  password: z.string().min(6, "Пароль має містити щонайменше 6 символів"),
  car: z.string().trim().min(2, "Вкажіть автомобіль"),
  plate: z.string().trim().min(3, "Вкажіть державний номер"),
  tariffId: z.string().min(1, "Оберіть тариф"),
});

export const driverUpdateSchema = z.object({
  cityId: cityIdSchema,
  name: z.string().trim().min(2, "Вкажіть ім'я"),
  phone: z.string().trim().min(7, "Вкажіть номер телефону"),
  email: z.email("Вкажіть коректну електронну пошту"),
  password: z
    .union([z.literal(""), z.string().min(6, "Пароль має містити щонайменше 6 символів")])
    .optional(),
  car: z.string().trim().min(2, "Вкажіть автомобіль"),
  plate: z.string().trim().min(3, "Вкажіть державний номер"),
  tariffId: z.string().min(1, "Оберіть тариф"),
});

export const tariffSchema = z.object({
  cityId: cityIdSchema,
  name: z.string().trim().min(2, "Вкажіть назву тарифу"),
  basePrice: z
    .number({ error: "Вкажіть базову ціну" })
    .int("Сума має бути цілим числом")
    .min(0, "Сума не може бути від'ємною"),
  pricePerKm: z
    .number({ error: "Вкажіть ціну за кілометр" })
    .int("Сума має бути цілим числом")
    .min(0, "Сума не може бути від'ємною"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type DistanceInput = z.infer<typeof distanceSchema>;
export type OrderInput = z.infer<typeof orderSchema>;
export type CityInput = z.infer<typeof citySchema>;
export type CityUpdateInput = z.infer<typeof cityUpdateSchema>;
export type DriverInput = z.infer<typeof driverSchema>;
export type DriverUpdateInput = z.infer<typeof driverUpdateSchema>;
export type TariffInput = z.infer<typeof tariffSchema>;
