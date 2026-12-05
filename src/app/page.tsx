import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  Clock3,
  CreditCard,
  LogIn,
  MapPin,
  Navigation,
  Route,
  UserPlus,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { calcPrice, formatPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const activeCities = await db.city.findMany({
    where: { status: "active" },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });
  const city =
    activeCities.find((item) => item.slug === params.city) ?? activeCities[0];

  if (!city) {
    return {
      title: "Таксі Сервіс — замовлення таксі онлайн",
      description:
        "Автоматизована система сервісу таксі: замовляйте поїздки, обирайте тариф і відстежуйте статус виконання в особистому кабінеті.",
    };
  }

  return {
    title: `Таксі у ${city.name} — Таксі Сервіс`,
    description: `Замовляйте таксі онлайн у ${city.name}: автоматичний підбір водія, прозора вартість і статус поїздки в особистому кабінеті.`,
  };
}

const cabinetPaths: Record<string, string> = {
  passenger: "/passenger",
  driver: "/driver",
  admin: "/admin",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  const params = await searchParams;

  const [user, cities] = await Promise.all([
    getCurrentUser(),
    db.city.findMany({
      orderBy: { name: "asc" },
      select: { id: true, slug: true, name: true, status: true },
    }),
  ]);

  const activeCities = cities.filter((city) => city.status === "active");
  const soonCities = cities.filter((city) => city.status === "soon");
  const requestedCity =
    typeof params.city === "string"
      ? activeCities.find((city) => city.slug === params.city)
      : undefined;
  const selectedCity = requestedCity ?? activeCities[0] ?? null;
  const cityName = selectedCity?.name;

  const [tariffs, sampleDriver] = selectedCity
    ? await Promise.all([
        db.tariff.findMany({
          where: { cityId: selectedCity.id },
          orderBy: { basePrice: "asc" },
          select: { id: true, name: true, basePrice: true, pricePerKm: true },
        }),
        db.driver.findFirst({
          where: { cityId: selectedCity.id },
          orderBy: [{ isOnline: "desc" }, { user: { name: "asc" } }],
          select: {
            car: true,
            plate: true,
            isOnline: true,
            user: { select: { name: true } },
          },
        }),
      ])
    : [[], null];

  const features = [
    {
      icon: Navigation,
      title: "Автоматичний підбір водія",
      description:
        "Система обирає вільного водія вашого тарифу з найменшою кількістю виконаних поїздок.",
    },
    {
      icon: Wallet,
      title: "Прозора вартість",
      description: cityName
        ? `Система визначає відстань за адресами у ${cityName}, а ціна розраховується до підтвердження замовлення: базова ціна плюс відстань, помножена на ціну кілометра.`
        : "Система визначає відстань за адресами, а ціна розраховується до підтвердження замовлення: базова ціна плюс відстань, помножена на ціну кілометра.",
    },
    {
      icon: Clock3,
      title: "Розумна черга",
      description:
        "Якщо всі водії зайняті, замовлення чекає у черзі й автоматично призначається, щойно водій звільниться.",
    },
  ];

  const steps = [
    {
      icon: UserPlus,
      title: "Зареєструйтеся",
      description:
        "Створіть обліковий запис пасажира — це займає кілька хвилин.",
    },
    {
      icon: Route,
      title: "Опишіть поїздку",
      description: cityName
        ? `Вкажіть адреси у ${cityName}, оберіть тариф і спосіб оплати. Відстань і вартість з'являться автоматично.`
        : "Вкажіть адреси, оберіть тариф і спосіб оплати. Відстань і вартість з'являться автоматично.",
    },
    {
      icon: CarFront,
      title: "Вирушайте",
      description:
        "Система призначить водія. Статус поїздки та дані автомобіля видно в кабінеті.",
    },
  ];

  const registerHref = selectedCity
    ? `/register?city=${selectedCity.slug}`
    : "/register";
  const cabinetHref = user ? (cabinetPaths[user.role] ?? "/") : registerHref;
  const sampleTariff = tariffs[0];
  const samplePrice = sampleTariff
    ? calcPrice(sampleTariff.basePrice, sampleTariff.pricePerKm, 5)
    : null;
  const sampleDriverName = sampleDriver?.user.name ?? "Ваш водій";
  const sampleDriverInitials = sampleDriver
    ? sampleDriver.user.name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "ТС";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/"
            className="flex items-center gap-2 font-heading text-lg font-semibold"
          >
            <CarFront className="size-5" />
            <span>Таксі Сервіс</span>
          </Link>

          <nav
            aria-label="Головна навігація"
            className="hidden items-center gap-1 md:flex"
          >
            <Link
              href="#features"
              className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Можливості
            </Link>
            <Link
              href="#cities"
              className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Міста
            </Link>
            <Link
              href="#tariffs"
              className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Тарифи
            </Link>
            <Link
              href="#how-it-works"
              className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Як це працює
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href={cabinetHref} />}
              >
                <CarFront />
                Мій кабінет
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden sm:inline-flex"
                  nativeButton={false}
                  render={<Link href="/login" />}
                >
                  <LogIn />
                  Увійти
                </Button>
                <Button
                  size="sm"
                  nativeButton={false}
                  render={<Link href={registerHref} />}
                >
                  <UserPlus />
                  Реєстрація
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b bg-muted/30">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-2 lg:gap-16">
            <div className="flex min-w-0 flex-col items-start">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="bg-background">
                  Автоматизована система сервісу таксі
                </Badge>
                <Badge variant="outline" className="bg-background">
                  <MapPin className="size-3.5" />
                  {cityName ? `Працюємо у ${cityName}` : "Сервіс скоро з'явиться"}
                </Badge>
              </div>

              <h1 className="mt-5 max-w-xl font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                Замовляйте таксі онлайн — без дзвінків і очікування
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {cityName
                  ? `Сервіс працює у ${cityName}. Вкажіть адреси — система сама визначить відстань по дорогах, розрахує вартість і призначить вільного водія. Статус поїздки завжди видно в особистому кабінеті.`
                  : "Сервіс готується до запуску в нових містах. Оберіть місто зі списку нижче або завітайте трохи пізніше."}
              </p>

              <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                <Button
                  size="lg"
                  className="h-11 px-5 text-base"
                  nativeButton={false}
                  render={<Link href={cabinetHref} />}
                >
                  {user ? "Перейти в кабінет" : "Замовити поїздку"}
                  <ArrowRight />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 px-5 text-base"
                  nativeButton={false}
                  render={<Link href={user ? "#tariffs" : "/login"} />}
                >
                  {user ? "Переглянути тарифи" : "Увійти в кабінет"}
                </Button>
              </div>

              <ul className="mt-8 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-6">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                  Автоматичне призначення водія
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                  Прозора ціна поїздки
                </li>
              </ul>
            </div>

            <div className="relative mx-auto w-full min-w-0 max-w-md">
              <div
                aria-hidden
                className="absolute inset-0 rounded-[2rem] bg-background/70 ring-1 ring-foreground/5 sm:-inset-5"
              />
              <div className="relative rounded-2xl bg-card p-5 shadow-sm ring-1 ring-foreground/10 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-heading text-sm font-semibold">
                    Нове замовлення
                  </p>
                  <Badge
                    variant="outline"
                    className="border-transparent bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                  >
                    У черзі
                  </Badge>
                </div>

                <div className="mt-5 flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-foreground" />
                    <div className="flex flex-col">
                      <span className="text-xs text-muted-foreground">Звідки</span>
                      <span className="text-sm font-medium">
                        вул. Центральна, 1
                      </span>
                    </div>
                  </div>
                  <div className="ml-[4px] h-5 w-px bg-border" />
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 size-3.5 shrink-0" />
                    <div className="flex flex-col">
                      <span className="text-xs text-muted-foreground">Куди</span>
                      <span className="text-sm font-medium">
                        вул. Паркова, 10
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2.5">
                  <span className="text-xs text-muted-foreground">Відстань</span>
                  <span className="text-sm font-medium">5 км</span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-sm text-muted-foreground">
                    Орієнтовна вартість
                  </span>
                  <span className="font-heading text-xl font-semibold">
                    {samplePrice === null ? "—" : formatPrice(samplePrice)}
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-lg border p-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    {sampleDriverInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {sampleDriverName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {sampleDriver
                        ? `${sampleDriver.car} · ${sampleDriver.plate}`
                        : "Автомобіль призначимо після замовлення"}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "flex shrink-0 items-center gap-1 text-xs font-medium",
                      sampleDriver?.isOnline
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-muted-foreground"
                    )}
                  >
                    {sampleDriver?.isOnline ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      <Clock3 className="size-3.5" />
                    )}
                    {sampleDriver?.isOnline ? "Онлайн" : "Очікує"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="cities" className="border-b">
          <div className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-12 sm:py-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="font-heading text-2xl font-semibold sm:text-3xl">
                  Міста обслуговування
                </h2>
                <p className="mt-2 text-muted-foreground">
                  Оберіть місто, щоб побачити місцеві тарифи та зареєструватися.
                </p>
              </div>
              {selectedCity && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="size-4" />
                  Обрано:{" "}
                  <span className="font-medium text-foreground">
                    {selectedCity.name}
                  </span>
                </p>
              )}
            </div>

            {cities.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="Міста ще не підключені"
                description="Сервіс готується до запуску. Спробуйте пізніше."
                className="mt-6"
              />
            ) : (
              <div className="mt-6 flex flex-wrap gap-2">
                {activeCities.map((city) => {
                  const isSelected = city.id === selectedCity?.id;

                  return (
                    <Link
                      key={city.id}
                      href={`/?city=${city.slug}#tariffs`}
                      aria-current={isSelected ? "true" : undefined}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors",
                        isSelected
                          ? "border-transparent bg-primary text-primary-foreground"
                          : "bg-background hover:bg-muted"
                      )}
                    >
                      <MapPin className="size-4" />
                      {city.name}
                    </Link>
                  );
                })}

                {soonCities.map((city) => (
                  <span
                    key={city.id}
                    className="inline-flex items-center gap-2 rounded-full border border-dashed px-4 py-2 text-sm text-muted-foreground"
                  >
                    <MapPin className="size-4" />
                    {city.name}
                    <Badge
                      variant="outline"
                      className="border-transparent bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    >
                      Скоро
                    </Badge>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        <section
          id="features"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-14 sm:py-16"
        >
          <div className="max-w-2xl">
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl">
              Можливості сервісу
            </h2>
            <p className="mt-2 text-muted-foreground">
              Усе, що потрібно для швидкого та зрозумілого замовлення таксі.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title}>
                <CardHeader>
                  <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-muted">
                    <feature.icon className="size-5" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section
          id="tariffs"
          className="scroll-mt-20 border-y bg-muted/30"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="font-heading text-2xl font-semibold sm:text-3xl">
                  {cityName ? `Тарифи у ${cityName}` : "Тарифи та ціни"}
                </h2>
                <p className="mt-2 text-muted-foreground">
                  Вартість поїздки розраховується автоматично за формулою
                  «базова ціна + відстань × ціна за кілометр».
                </p>
              </div>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CreditCard className="size-4" />
                Оплата готівкою або карткою
              </p>
            </div>

            {tariffs.length === 0 ? (
              <EmptyState
                icon={CarFront}
                title="Тарифи тимчасово недоступні"
                description={
                  cityName
                    ? `У місті ${cityName} тарифи ще не налаштовані. Спробуйте пізніше.`
                    : "Оберіть місто, щоб побачити доступні тарифи."
                }
                className="mt-8"
              />
            ) : (
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tariffs.map((tariff) => (
                  <Card key={tariff.id}>
                    <CardHeader>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="text-lg">{tariff.name}</CardTitle>
                        <Badge variant="outline" className="bg-background">
                          5 км ≈{" "}
                          {formatPrice(
                            calcPrice(
                              tariff.basePrice,
                              tariff.pricePerKm,
                              5
                            )
                          )}
                        </Badge>
                      </div>
                      <CardDescription>
                        Орієнтовна вартість для поїздки містом.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2 text-sm">
                      <div className="flex items-center justify-between border-b pb-2">
                        <span className="text-muted-foreground">
                          Базова ціна
                        </span>
                        <span className="font-medium">
                          {formatPrice(tariff.basePrice)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          За кілометр
                        </span>
                        <span className="font-medium">
                          {formatPrice(tariff.pricePerKm)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        <section
          id="how-it-works"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-14 sm:py-16"
        >
          <div className="max-w-2xl">
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl">
              Як це працює
            </h2>
            <p className="mt-2 text-muted-foreground">
              Від реєстрації до поїздки — три прості кроки.
            </p>
          </div>

          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="flex flex-col gap-3 rounded-xl bg-card p-5 ring-1 ring-foreground/10"
              >
                <div className="flex items-center justify-between">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
                    <step.icon className="size-5" />
                  </div>
                  <span className="font-heading text-sm font-semibold text-muted-foreground">
                    0{index + 1}
                  </span>
                </div>
                <p className="font-heading font-semibold">{step.title}</p>
                <p className="text-sm text-muted-foreground">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t bg-muted/30">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-4 py-10 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-xl font-semibold">
                Готові замовити поїздку?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Створіть замовлення у кабінеті пасажира за кілька хвилин.
              </p>
            </div>
            <Button
              size="lg"
              className="h-10 px-5"
              nativeButton={false}
              render={<Link href={cabinetHref} />}
            >
              {user ? "Мій кабінет" : "Зареєструватися"}
              <ArrowRight />
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 font-heading font-semibold text-foreground">
            <CarFront className="size-4" />
            Таксі Сервіс
          </div>
          <nav
            aria-label="Навігація у підвалі"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link href="#tariffs" className="hover:text-foreground">
              Тарифи
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Вхід
            </Link>
            <Link href={registerHref} className="hover:text-foreground">
              Реєстрація
            </Link>
          </nav>
          <p>
            © {new Date().getFullYear()} Таксі Сервіс
            {cityName ? ` · ${cityName}` : ""}
          </p>
        </div>
      </footer>
    </div>
  );
}
