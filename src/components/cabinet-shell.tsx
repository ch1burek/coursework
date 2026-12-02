"use client";

import { CarFront, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type NavItem = {
  href: string;
  label: string;
};

type CabinetShellProps = {
  title: string;
  userName: string;
  items: NavItem[];
  children: React.ReactNode;
};

export function CabinetShell({
  title,
  userName,
  items,
  children,
}: CabinetShellProps) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-heading font-semibold">
            <CarFront className="size-5" />
            <span>Таксі Сервіс</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {userName}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              <LogOut />
              Вийти
            </Button>
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 pb-2">
          <span className="mr-2 shrink-0 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {title}
          </span>
          <nav
            aria-label="Розділи кабінету"
            className="flex items-center gap-1"
          >
            {items.map((item) => {
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
