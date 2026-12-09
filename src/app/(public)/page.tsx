import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  Clock3,
  CreditCard,
  MapPin,
  Navigation,
  Route,
  UserPlus,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { HeroIllustration } from "@/components/hero-illustration";
import { UkraineMap, type MapCity } from "@/components/map/ukraine-map";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { SafeImage } from "@/components/safe-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { getCurrentUser } from "@/lib/auth";
import { cityLocative } from "@/lib/cities";
import { db } from "@/lib/db";
import { calcPrice, formatPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";

import { TariffTabs } from "./tariff-tabs";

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
    title: `Таксі у ${cityLocative(city)} — Таксі Сервіс`,
    description: `Замовляйте таксі онлайн у ${cityLocative(city)}: автоматичний підбір водія, прозора вартість і статус поїздки в особистому кабінеті.`,
  };
}

const cabinetPaths: Record<string, string> = {
  passenger: "/passenger",
  driver: "/driver",
  admin: "/admin",
};

function activeCitiesLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return `${count} активне місто`;
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} активні міста`;
  }

  return `${count} активних міст`;
}

function mapCitiesLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return `${count} місто на карті`;
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} міста на карті`;
  }

  return `${count} міст на карті`;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  const params = await searchParams;

  const [user, cities, driverCount, completedRides] = await Promise.all([
    getCurrentUser(),
    db.city.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        lat: true,
        lon: true,
        status: true,
        tariffs: {
          orderBy: { basePrice: "asc" },
          select: {
            id: true,
            name: true,
            basePrice: true,
            pricePerKm: true,
          },
        },
      },
    }),
    db.driver.count(),
    db.order.count({ where: { status: "completed" } }),
  ]);

  const activeCities = cities.filter((city) => city.status === "active");
  const soonCities = cities.filter((city) => city.status === "soon");
  const requestedCity =
    typeof params.city === "string"
      ? activeCities.find((city) => city.slug === params.city)
      : undefined;
  const selectedCity = requestedCity ?? activeCities[0] ?? null;
  const cityIn = selectedCity ? cityLocative(selectedCity) : null;
  const tariffs = selectedCity?.tariffs ?? [];

  const sampleDriver = selectedCity
    ? await db.driver.findFirst({
        where: { cityId: selectedCity.id },
        orderBy: [{ isOnline: "desc" }, { user: { name: "asc" } }],
        select: {
          car: true,
          plate: true,
          isOnline: true,
          user: { select: { name: true } },
        },
      })
    : null;

  const features = [
    {
      icon: Navigation,
      title: "Автоматичний підбір водія",
      description:
        "Система сама обирає вільного водія вашого тарифу з найменшою кількістю виконаних поїздок.",
    },
    {
      icon: Wallet,
      title: "Прозора вартість",
      description: cityIn
        ? `Відстань рахується за адресами у ${cityIn}, а ціна — до підтвердження замовлення: посадка плюс кілометри.`
        : "Відстань рахується за адресами, а ціна відома до підтвердження замовлення: посадка плюс кілометри.",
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
      title: "Створіть акаунт",
      description:
        "Зареєструйтеся як пасажир — достатньо імені, телефону та міста.",
    },
    {
      icon: Route,
      title: "Вкажіть маршрут",
      description: cityIn
        ? `Введіть адреси у ${cityIn}, оберіть тариф і спосіб оплати. Відстань і ціна з'являться автоматично.`
        : "Введіть адреси, оберіть тариф і спосіб оплати. Відстань і ціна з'являться автоматично.",
    },
    {
      icon: CarFront,
      title: "Дочекайтеся водія",
      description:
        "Система призначить водія та покаже авто, номер і статус поїздки в кабінеті.",
    },
    {
      icon: CheckCircle2,
      title: "Завершіть поїздку",
      description:
        "Водій проводить поїздку за статусами, а історія та вартість залишаться в кабінеті.",
    },
  ];

  const faqItems = [
    {
      question: "Як розраховується вартість поїздки?",
      answer:
        "Ціна складається з базової вартості посадки та оплати за кожен кілометр. Система визначає відстань за введеними адресами й показує підсумок до підтвердження замовлення.",
    },
    {
      question: "Коли система призначає водія?",
      answer:
        "Відразу після створення замовлення система шукає вільного водія відповідного тарифу у вашому місті. Якщо всі зайняті, замовлення залишається у черзі й призначається автоматично, коли водій звільниться.",
    },
    {
      question: "Чи можна скасувати замовлення?",
      answer:
        "Так. Поки поїздка не завершена, її можна скасувати в кабінеті пасажира — кнопка скасування доступна для активного замовлення. Після завершення або скасування статус змінюється в історії.",
    },
    {
      question: "Як оплатити поїздку?",
      answer:
        "Під час замовлення оберіть готівку або картку. Спосіб оплати зберігається в замовленні та показується водієві й у вашій історії поїздок.",
    },
    {
      question: "У яких містах працює сервіс?",
      answer:
        activeCities.length > 0
          ? `Зараз сервіс працює в таких містах: ${activeCities
              .map((city) => city.name)
              .join(", ")}.${
              soonCities.length > 0
                ? ` Незабаром плануємо запуск у таких містах: ${soonCities
                    .map((city) => city.name)
                    .join(", ")}.`
                : ""
            }`
          : "Сервіс готується до запуску в нових містах. Стежте за оновленнями на цій сторінці.",
    },
    {
      question: "Як стати водієм сервісу?",
      answer:
        "Акаунт водія створює адміністратор сервісу: він додає водія до міста й тарифу. Після цього ви входите в кабінет водія, вмикаєте статус «онлайн» і отримуєте замовлення.",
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
  const sampleDriverName = sampleDriver?.user.name ?? null;

  const mapCities: MapCity[] = cities.map((city) => ({
    id: city.id,
    slug: city.slug,
    name: city.name,
    lat: city.lat,
    lon: city.lon,
    status: city.status,
  }));

  const driverCabinetHref = user
    ? (cabinetPaths[user.role] ?? "/login")
    : "/login";
  const driverCtaLabel =
    user?.role === "driver"
      ? "Кабінет водія"
      : user
        ? "Мій кабінет"
        : "Увійти як водій";

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 right-[-10%] size-[38rem] rounded-full bg-brand-soft blur-3xl"
        />
        <div className="container-page relative grid items-center gap-12 pt-10 pb-16 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pt-20 lg:pb-24">
          <div className="flex min-w-0 flex-col items-start">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-brand"
              />
              Автоматизована система сервісу таксі
            </span>

            <h1 className="display-1 mt-6 max-w-[13ch] text-foreground">
              Місто ближче, ніж здається.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {cityIn
                ? `Замовляйте таксі онлайн у ${cityIn}: вкажіть адреси, оберіть тариф — система розрахує вартість і призначить вільного водія.`
                : "Замовляйте таксі онлайн: вкажіть адреси, оберіть тариф — система розрахує вартість і призначить вільного водія."}
            </p>

            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href={cabinetHref} />}
              >
                {user ? "Перейти в кабінет" : "Замовити поїздку"}
                <ArrowRight />
              </Button>
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                render={<Link href="#how-it-works" />}
              >
                Як це працює
              </Button>
            </div>

            <ul className="mt-8 flex flex-col gap-2.5 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-6">
              {[
                "Ціна до підтвердження",
                "Автопідбір водія",
                "Статус у кабінеті",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-brand" />
                  {item}
                </li>
              ))}
            </ul>

            {selectedCity && (
              <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="size-4 text-brand" />
                Працюємо у{" "}
                <span className="font-semibold text-foreground">{cityIn}</span>
              </p>
            )}
          </div>

          <div className="relative mx-auto w-full min-w-0 max-w-[34rem]">
            <HeroIllustration />

            <div className="absolute -bottom-5 right-4 rounded-2xl border border-border bg-white/95 p-4 shadow-[0_18px_50px_-24px_rgba(15,27,61,0.45)] backdrop-blur sm:bottom-6 sm:right-6">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Орієнтовно, 5 км
              </p>
              <p className="mt-1 font-heading text-2xl font-bold tracking-tight">
                {samplePrice === null ? "Оберіть тариф" : formatPrice(samplePrice)}
              </p>
              {sampleDriverName && (
                <p className="mt-0.5 max-w-[11rem] truncate text-xs text-muted-foreground">
                  Водій: {sampleDriverName}
                </p>
              )}
            </div>

            <span className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-2 text-xs font-semibold text-foreground shadow-sm backdrop-blur sm:top-6 sm:right-6">
              <span
                aria-hidden="true"
                className="size-2 animate-pulse rounded-full bg-success"
              />
              Водій у дорозі
            </span>
          </div>
        </div>
      </section>

      {/* Реальні показники */}
      <section className="border-y border-border bg-white">
        <div className="container-page grid grid-cols-2 gap-y-10 py-10 sm:grid-cols-4 sm:divide-x sm:divide-border sm:py-12">
          {[
            {
              value: activeCities.length,
              label: "міст підключено",
            },
            {
              value: driverCount,
              label: "водіїв у сервісі",
            },
            {
              value: completedRides,
              label: "виконано поїздок",
            },
          ].map((stat) => (
            <div key={stat.label} className="sm:px-8 sm:first:pl-0">
              <p className="font-heading text-4xl font-bold tracking-[-0.04em] sm:text-5xl">
                <CountUp value={stat.value} />
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}

          <div className="sm:px-8">
            <p className="font-heading text-4xl font-bold tracking-[-0.04em] sm:text-5xl">
              24/7
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              сервіс приймає замовлення
            </p>
          </div>
        </div>
      </section>

      {/* Переваги */}
      <section id="features" className="section-space scroll-mt-24">
        <div className="container-page">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">Переваги</p>
            <h2 className="display-2 mt-3">
              Менше кроків. Більше ясності.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Сервіс бере на себе підбір водія, розрахунок відстані та
              відстеження статусу — вам залишається маршрут.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {features.map((feature, index) => (
              <Reveal key={feature.title} delay={index * 0.07}>
                <article className="h-full rounded-3xl border border-border bg-white p-7 transition-colors duration-300 hover:border-brand/40">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                    <feature.icon className="size-6" strokeWidth={1.8} />
                  </div>
                  <h3 className="mt-6 text-xl font-bold tracking-[-0.02em]">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Як це працює */}
      <section
        id="how-it-works"
        className="scroll-mt-24 border-y border-border bg-surface"
      >
        <div className="container-page section-space">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">Як це працює</p>
            <h2 className="display-2 mt-3">Від адреси до адреси</h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Чотири зрозумілі кроки — без дзвінків диспетчеру та ручного
              узгодження ціни.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.06}>
                <article className="flex h-full flex-col rounded-3xl border border-border bg-white p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <step.icon className="size-5" strokeWidth={1.8} />
                    </div>
                    <span className="font-heading text-sm font-bold tracking-widest text-muted-foreground/60">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold tracking-[-0.01em]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Тарифи */}
      <section id="tariffs" className="section-space scroll-mt-24">
        <div className="container-page">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <Reveal className="max-w-2xl">
              <p className="eyebrow">Тарифи</p>
              <h2 className="display-2 mt-3">
                {cityIn ? `Тарифи у ${cityIn}` : "Тарифи та ціни"}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Вартість — це посадка плюс відстань, помножена на ціну
                кілометра. Підсумок видно до підтвердження замовлення.
              </p>
            </Reveal>
            <p className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-white px-4 py-2 text-sm text-muted-foreground">
              <CreditCard className="size-4 text-brand" />
              Оплата готівкою або карткою
            </p>
          </div>

          {activeCities.length === 0 ? (
            <div className="mt-10">
              <EmptyState
                icon={CarFront}
                title="Тарифи тимчасово недоступні"
                description="Сервіс ще не працює в жодному місті. Спробуйте пізніше."
              />
            </div>
          ) : (
            <TariffTabs
              cities={activeCities.map((city) => ({
                id: city.id,
                slug: city.slug,
                name: city.name,
                tariffs: city.tariffs,
              }))}
              selectedSlug={selectedCity?.slug ?? activeCities[0]!.slug}
              isAuthenticated={Boolean(user)}
            />
          )}
        </div>
      </section>

      {/* Де ми працюємо */}
      <section
        id="cities"
        className="scroll-mt-24 border-y border-border bg-surface"
      >
        <div className="container-page section-space">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
            <Reveal>
              <p className="eyebrow">Географія</p>
              <h2 className="display-2 mt-3">Де ми працюємо</h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
                Сервіс уже приймає замовлення в активних містах на карті.
                Наступні міста позначені пунктиром — там ми готуємо запуск.
              </p>

              <div className="mt-8 flex flex-wrap gap-2">
                {activeCities.map((city) => {
                  const isSelected = city.id === selectedCity?.id;

                  return (
                    <Link
                      key={city.id}
                      href={`/?city=${city.slug}#tariffs`}
                      aria-current={isSelected ? "true" : undefined}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                        isSelected
                          ? "border-transparent bg-brand text-white"
                          : "border-border bg-white text-foreground hover:border-brand/40"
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
                    className="inline-flex items-center gap-2 rounded-full border border-dashed border-border bg-white/60 px-4 py-2 text-sm text-muted-foreground"
                  >
                    <MapPin className="size-4" />
                    {city.name}
                    <Badge
                      variant="outline"
                      className="border-transparent bg-warning-soft px-2 py-0 text-[0.65rem] font-semibold text-warning"
                    >
                      Скоро
                    </Badge>
                  </span>
                ))}
              </div>

              <ul className="mt-8 flex flex-col gap-3 text-sm text-muted-foreground">
                <li className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full bg-brand"
                  />
                  Працює зараз — можна замовити поїздку
                </li>
                <li className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-full border-[1.5px] border-dashed border-muted-foreground/70"
                  />
                  Скоро — готуємо запуск
                </li>
              </ul>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="rounded-3xl border border-border bg-white p-3 sm:p-6">
                <div className="flex items-center justify-between gap-3 px-2 pb-4 sm:px-3">
                  <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                    Україна
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {activeCitiesLabel(activeCities.length)} ·{" "}
                    {mapCitiesLabel(cities.length)}
                  </p>
                </div>
                <UkraineMap
                  cities={mapCities}
                  selectedCityId={selectedCity?.id}
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Водіям */}
      <section id="drivers" className="section-space scroll-mt-24">
        <div className="container-page grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          <Reveal className="mx-auto w-full max-w-md">
            <div className="relative aspect-4/5 w-full overflow-hidden rounded-3xl border border-border bg-surface">
              <SafeImage
                src="/images/driver.webp"
                alt="Водій таксі за кермом автомобіля"
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover"
                fallbackClassName="rounded-3xl"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0f1b3d]/70 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                <p className="text-sm font-semibold text-white">
                  Кабінет водія
                </p>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-foreground">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-success"
                  />
                  Онлайн
                </span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="eyebrow">Водіям</p>
            <h2 className="display-2 mt-3">Ваш графік. Ваші поїздки.</h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Ви самі вирішуєте, коли бути на лінії. Кабінет показує поточне
              замовлення, історію та суми за виконані поїздки.
            </p>

            <ul className="mt-8 flex flex-col gap-4">
              {[
                {
                  icon: Navigation,
                  title: "Онлайн або офлайн",
                  description:
                    "Один перемикач визначає, чи можете ви отримувати нові замовлення.",
                },
                {
                  icon: CarFront,
                  title: "Замовлення вашого міста",
                  description:
                    "Система пропонує поїздки за вашим тарифом із черги міста.",
                },
                {
                  icon: Wallet,
                  title: "Заробіток в одному місці",
                  description:
                    "Історія поїздок і підсумкові суми доступні у кабінеті.",
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <item.icon className="size-5" strokeWidth={1.8} />
                  </div>
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href={driverCabinetHref} />}
              >
                {driverCtaLabel}
                <ArrowRight />
              </Button>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Акаунт водія створює адміністратор сервісу.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="scroll-mt-24 border-y border-border bg-surface"
      >
        <div className="container-page section-space grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <Reveal>
            <p className="eyebrow">FAQ</p>
            <h2 className="display-2 mt-3">Часті запитання</h2>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
              Коротко про ціну, призначення водія, оплату й роботу сервісу.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <Accordion className="rounded-3xl border border-border bg-white px-6 sm:px-8">
              {faqItems.map((item, index) => (
                <AccordionItem
                  key={item.question}
                  value={`faq-${index}`}
                >
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionContent>{item.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </div>
      </section>

      {/* Фінальний заклик */}
      <section className="section-space">
        <div className="container-page">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-brand px-6 py-14 text-white sm:px-12 sm:py-20">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full border border-white/20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 -left-10 size-80 rounded-full border border-white/15"
              />
              <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold tracking-[0.18em] text-white/70 uppercase">
                    Готові вирушити?
                  </p>
                  <h2 className="display-2 mt-3 text-white">
                    Ваша наступна поїздка — за кілька кліків.
                  </h2>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80">
                    Створіть замовлення, оберіть тариф і відстежуйте статус у
                    кабінеті. Ціна відома до підтвердження.
                  </p>
                </div>
                <Button
                  size="lg"
                  variant="secondary"
                  className="bg-white text-foreground hover:bg-white/90"
                  nativeButton={false}
                  render={<Link href={cabinetHref} />}
                >
                  {user ? "Мій кабінет" : "Замовити поїздку"}
                  <ArrowRight />
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
