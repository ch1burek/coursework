import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Вкажіть коректну електронну пошту"),
  password: z.string().min(6, "Пароль має містити щонайменше 6 символів"),
});

export const registerSchema = z
  .object({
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
  name: z.string().trim().min(2, "Вкажіть ім'я"),
  phone: z.string().trim().min(7, "Вкажіть номер телефону"),
});

export const distanceSchema = z.object({
  from: z.string().trim().min(3, "Вкажіть адресу відправлення"),
  to: z.string().trim().min(3, "Вкажіть адресу призначення"),
});

export const orderSchema = z.object({
  fromAddr: z.string().trim().min(3, "Вкажіть адресу відправлення"),
  toAddr: z.string().trim().min(3, "Вкажіть адресу призначення"),
  // Відстань завжди перераховується на сервері, клієнтське значення не є довіреним.
  distanceKm: z.number().optional(),
  tariffId: z.string().min(1, "Оберіть тариф"),
  paymentMethod: z.enum(["cash", "card"], {
    message: "Оберіть спосіб оплати",
  }),
});

export const driverSchema = z.object({
  name: z.string().trim().min(2, "Вкажіть ім'я"),
  phone: z.string().trim().min(7, "Вкажіть номер телефону"),
  email: z.email("Вкажіть коректну електронну пошту"),
  password: z.string().min(6, "Пароль має містити щонайменше 6 символів"),
  car: z.string().trim().min(2, "Вкажіть автомобіль"),
  plate: z.string().trim().min(3, "Вкажіть державний номер"),
  tariffId: z.string().min(1, "Оберіть тариф"),
});

export const driverUpdateSchema = z.object({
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
export type DriverInput = z.infer<typeof driverSchema>;
export type DriverUpdateInput = z.infer<typeof driverUpdateSchema>;
export type TariffInput = z.infer<typeof tariffSchema>;
