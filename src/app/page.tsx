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

export const metadata: Metadata = {
  title: "Таксі Сервіс — замовлення таксі онлайн",
  description:
    "Автоматизована система сервісу таксі у Вінниці: замовляйте поїздки, обирайте тариф і відстежуйте статус виконання в особистому кабінеті.",
};

const cabinetPaths: Record<string, string> = {
  passenger: "/passenger",
  driver: "/driver",
  admin: "/admin",
};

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
    description:
      "Система визначає відстань за адресами у Вінниці, а ціна розраховується до підтвердження замовлення: базова ціна плюс відстань, помножена на ціну кілометра.",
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
    description:
      "Вкажіть адреси у Вінниці, оберіть тариф і спосіб оплати. Відстань і вартість з'являться автоматично.",
  },
  {
    icon: CarFront,
    title: "Вирушайте",
    description:
      "Система призначить водія. Статус поїздки та дані автомобіля видно в кабінеті.",
  },
];

export default async function HomePage() {
  const [user, tariffs] = await Promise.all([
    getCurrentUser(),
    db.tariff.findMany({
      orderBy: { basePrice: "asc" },
      select: { id: true, name: true, basePrice: true, pricePerKm: true },
    }),
  ]);

  const cabinetHref = user ? (cabinetPaths[user.role] ?? "/") : "/register";
  const sampleTariff = tariffs[0];
  const samplePrice = sampleTariff
    ? calcPrice(sampleTariff.basePrice, sampleTariff.pricePerKm, 5)
    : null;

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
                  render={<Link href="/register" />}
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
                  Працюємо у Вінниці
                </Badge>
              </div>

              <h1 className="mt-5 max-w-xl font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                Замовляйте таксі онлайн — без дзвінків і очікування
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Сервіс працює у Вінниці. Вкажіть адреси — система сама визначить
                відстань по дорогах, розрахує вартість і призначить вільного
                водія. Статус поїздки завжди видно в особистому кабінеті.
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
                        вул. Соборна, 59
                      </span>
                    </div>
                  </div>
                  <div className="ml-[4px] h-5 w-px bg-border" />
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 size-3.5 shrink-0" />
                    <div className="flex flex-col">
                      <span className="text-xs text-muted-foreground">Куди</span>
                      <span className="text-sm font-medium">
                        вул. Келецька, 82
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
                    АШ
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      Андрій Шевченко
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      Renault Logan · AA 1001 BB
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" />
                    Онлайн
                  </span>
                </div>
              </div>
            </div>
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
                  Тарифи та ціни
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
                description="Спробуйте оновити сторінку трохи пізніше."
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
            <Link href="/register" className="hover:text-foreground">
              Реєстрація
            </Link>
          </nav>
          <p>© {new Date().getFullYear()} Таксі Сервіс · Вінниця</p>
        </div>
      </footer>
    </div>
  );
}
