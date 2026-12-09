"use client";

import { ArrowRight, LayoutDashboard, LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type HeaderRole = "passenger" | "driver" | "admin";

export type HeaderUser = {
  name: string;
  role: HeaderRole;
};

const navItems = [
  { href: "/#tariffs", label: "Тарифи" },
  { href: "/#cities", label: "Де працюємо" },
  { href: "/#drivers", label: "Водіям" },
  { href: "/#faq", label: "FAQ" },
];

const cabinetPaths: Record<HeaderRole, string> = {
  passenger: "/passenger",
  driver: "/driver",
  admin: "/admin",
};

const cabinetLabels: Record<HeaderRole, string> = {
  passenger: "Кабінет пасажира",
  driver: "Кабінет водія",
  admin: "Адмін-панель",
};

export function SiteHeaderClient({ user }: { user: HeaderUser | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 10);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const cabinetHref = user ? cabinetPaths[user.role] : "/passenger";

  function handleSignOut() {
    void signOut({ callbackUrl: "/" });
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b transition-colors duration-300",
        scrolled
          ? "border-border bg-white/90 backdrop-blur-xl"
          : "border-transparent bg-transparent"
      )}
    >
      <div className="container-page flex h-20 items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Таксі Сервіс — на головну"
          className="group flex shrink-0 items-baseline gap-1.5"
        >
          <span className="font-heading text-xl font-extrabold tracking-[-0.04em] text-foreground">
            Таксі
          </span>
          <span
            aria-hidden="true"
            className="size-1.5 self-center rounded-full bg-brand transition-transform duration-300 group-hover:scale-125"
          />
          <span className="text-sm font-semibold text-muted-foreground">
            Сервіс
          </span>
        </Link>

        <nav
          aria-label="Головна навігація"
          className="hidden items-center gap-1 lg:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-brand-soft hover:text-brand"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Button
                variant="ghost"
                nativeButton={false}
                render={<Link href={cabinetHref} />}
              >
                <LayoutDashboard />
                Кабінет
              </Button>
              <Button variant="outline" onClick={handleSignOut}>
                <LogOut />
                Вийти
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" nativeButton={false} render={<Link href="/login" />}>
                Увійти
              </Button>
              <Button nativeButton={false} render={<Link href="/passenger" />}>
                Замовити
                <ArrowRight />
              </Button>
            </>
          )}
        </div>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Відкрити меню"
              />
            }
          >
            <Menu />
          </SheetTrigger>
          <SheetContent
            side="right"
            className="w-[min(88vw,22rem)] bg-white px-0"
          >
            <SheetHeader className="px-6 pt-6">
              <SheetTitle className="text-lg font-extrabold tracking-[-0.03em]">
                Таксі Сервіс
              </SheetTitle>
              <SheetDescription>
                {user ? cabinetLabels[user.role] : "Навігація сайту"}
              </SheetDescription>
            </SheetHeader>

            <nav
              aria-label="Мобільна навігація"
              className="flex flex-col gap-1 px-3"
            >
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-2xl px-4 py-3 text-base font-semibold text-foreground transition-colors hover:bg-brand-soft hover:text-brand"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-2 border-t border-border p-5">
              {user ? (
                <>
                  <p className="px-1 pb-1 text-sm text-muted-foreground">
                    {user.name}
                  </p>
                  <Button
                    nativeButton={false}
                    render={
                      <Link href={cabinetHref} onClick={() => setMenuOpen(false)} />
                    }
                  >
                    <LayoutDashboard />
                    Кабінет
                  </Button>
                  <Button variant="outline" onClick={handleSignOut}>
                    <LogOut />
                    Вийти
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    nativeButton={false}
                    render={
                      <Link href="/passenger" onClick={() => setMenuOpen(false)} />
                    }
                  >
                    Замовити
                    <ArrowRight />
                  </Button>
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link href="/login" onClick={() => setMenuOpen(false)} />
                    }
                  >
                    Увійти
                  </Button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
