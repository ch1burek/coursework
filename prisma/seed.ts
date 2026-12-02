import { hash } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await hash("admin123", 10);
  const driverPassword = await hash("driver123", 10);
  const passengerPassword = await hash("passenger123", 10);

  await prisma.order.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tariff.deleteMany();

  await prisma.user.create({
    data: {
      name: "Адміністратор",
      phone: "+380 44 000 00 01",
      email: "admin@taxi.ua",
      passwordHash: adminPassword,
      role: "admin",
    },
  });

  const economy = await prisma.tariff.create({
    data: { name: "Економ", basePrice: 50, pricePerKm: 10 },
  });
  const comfort = await prisma.tariff.create({
    data: { name: "Комфорт", basePrice: 70, pricePerKm: 14 },
  });
  const business = await prisma.tariff.create({
    data: { name: "Бізнес", basePrice: 100, pricePerKm: 20 },
  });

  await prisma.user.create({
    data: {
      name: "Олена Ковальчук",
      phone: "+380 67 111 11 11",
      email: "olena@taxi.ua",
      passwordHash: passengerPassword,
      role: "passenger",
    },
  });

  await prisma.user.create({
    data: {
      name: "Ігор Мельник",
      phone: "+380 67 222 22 22",
      email: "ihor@taxi.ua",
      passwordHash: passengerPassword,
      role: "passenger",
    },
  });

  const drivers = [
    {
      name: "Андрій Шевченко",
      phone: "+380 50 100 00 01",
      email: "andrii@taxi.ua",
      car: "Renault Logan",
      plate: "AA 1001 BB",
      tariffId: economy.id,
    },
    {
      name: "Сергій Бондар",
      phone: "+380 50 100 00 02",
      email: "serhii@taxi.ua",
      car: "Volkswagen Passat",
      plate: "AA 1002 BB",
      tariffId: comfort.id,
    },
    {
      name: "Марія Ткаченко",
      phone: "+380 50 100 00 03",
      email: "maria@taxi.ua",
      car: "Toyota Camry",
      plate: "AA 1003 BB",
      tariffId: business.id,
    },
    {
      name: "Дмитро Лисенко",
      phone: "+380 50 100 00 04",
      email: "dmytro@taxi.ua",
      car: "Daewoo Lanos",
      plate: "AA 1004 BB",
      tariffId: economy.id,
    },
  ];

  for (const driver of drivers) {
    const user = await prisma.user.create({
      data: {
        name: driver.name,
        phone: driver.phone,
        email: driver.email,
        passwordHash: driverPassword,
        role: "driver",
      },
    });

    await prisma.driver.create({
      data: {
        userId: user.id,
        car: driver.car,
        plate: driver.plate,
        tariffId: driver.tariffId,
      },
    });
  }

  console.log("Базу даних заповнено. Адмін: admin@taxi.ua / admin123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
