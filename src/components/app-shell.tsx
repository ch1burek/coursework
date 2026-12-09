"use client";

import type { LucideIcon } from "lucide-react";
import {
  CarFront,
  ChevronsUpDown,
  ClipboardList,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Navigation,
  Tags,
  UserRound,
  UsersRound,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export type AppNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export type AppRole = "passenger" | "driver" | "admin";

type AppUser = {
  name: string | null;
  email: string | null;
};

type AppShellProps = {
  role: AppRole;
  user: AppUser;
  children: React.ReactNode;
};

const NAV_BY_ROLE: Record<
  AppRole,
  { roleLabel: string; items: AppNavItem[] }
> = {
  passenger: {
    roleLabel: "Кабінет пасажира",
    items: [
      { href: "/passenger", label: "Замовлення", icon: CarFront },
      { href: "/passenger/orders", label: "Мої поїздки", icon: History },
      { href: "/passenger/profile", label: "Профіль", icon: UserRound },
    ],
  },
  driver: {
    roleLabel: "Кабінет водія",
    items: [
      { href: "/driver", label: "Поточна поїздка", icon: Navigation },
      { href: "/driver/earnings", label: "Заробіток", icon: Wallet },
    ],
  },
  admin: {
    roleLabel: "Адмін-панель",
    items: [
      { href: "/admin", label: "Дашборд", icon: LayoutDashboard },
      { href: "/admin/cities", label: "Міста", icon: MapPinned },
      { href: "/admin/drivers", label: "Водії", icon: UsersRound },
      { href: "/admin/tariffs", label: "Тарифи", icon: Tags },
      { href: "/admin/orders", label: "Замовлення", icon: ClipboardList },
    ],
  },
};

function initials(name: string | null, email: string | null) {
  const source = name?.trim() || email?.trim() || "К";

  return source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function findActiveItem(pathname: string, items: AppNavItem[]) {
  return items
    .filter(
      (item) =>
        pathname === item.href ||
        (item.href !== "/" && pathname.startsWith(`${item.href}/`))
    )
    .sort((a, b) => b.href.length - a.href.length)[0];
}

function Avatar({
  name,
  email,
  className,
}: AppUser & { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand",
        className
      )}
    >
      {initials(name, email)}
    </span>
  );
}

function UserMenu({
  user,
  roleLabel,
  compact = false,
}: {
  user: AppUser;
  roleLabel: string;
  compact?: boolean;
}) {
  function handleSignOut() {
    void signOut({ callbackUrl: "/" });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Меню користувача"
        className={cn(
          "flex items-center gap-3 rounded-xl text-left outline-hidden transition-colors hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-ring",
          compact
            ? "rounded-full border border-border bg-white p-0.5 hover:border-brand/40"
            : "w-full p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
        )}
      >
        <Avatar
          {...user}
          className={compact ? "size-8" : "group-data-[collapsible=icon]:size-8"}
        />
        {!compact && (
          <>
            <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <span className="block truncate text-sm font-semibold">
                {user.name ?? "Користувач"}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {user.email ?? roleLabel}
              </span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block text-xs text-muted-foreground">
              {roleLabel}
            </span>
            <span className="block truncate text-sm font-semibold text-foreground">
              {user.email ?? user.name}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/" />}>
            <Home />
            На головну
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
            <LogOut />
            Вийти
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TopBar({
  roleLabel,
  user,
  items,
}: {
  roleLabel: string;
  user: AppUser;
  items: AppNavItem[];
}) {
  const pathname = usePathname();
  const activeItem = findActiveItem(pathname, items);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-white/85 px-4 backdrop-blur-xl sm:px-6">
      <SidebarTrigger
        className="-ml-1 md:hidden"
        aria-label="Відкрити бічне меню"
        title="Меню"
      />
      <Separator orientation="vertical" className="h-6 md:hidden" />
      <div className="min-w-0 flex-1">
        <p className="hidden truncate text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase sm:block">
          {roleLabel}
        </p>
        <p className="truncate text-sm font-semibold">
          {activeItem?.label ?? "Огляд"}
        </p>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Link
          href="/"
          className="hidden rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-brand/30 hover:text-brand sm:inline-flex"
        >
          На сайт
        </Link>
        <div className="md:hidden">
          <UserMenu user={user} roleLabel={roleLabel} compact />
        </div>
      </div>
    </header>
  );
}

export function AppShell({ role, user, children }: AppShellProps) {
  const pathname = usePathname();
  const { roleLabel, items } = NAV_BY_ROLE[role];
  const activeItem = findActiveItem(pathname, items);

  return (
    // open => бічне меню на десктопі завжди розгорнуте; мобільне відкривається окремо.
    <SidebarProvider open>
      <Sidebar collapsible="icon" className="border-r border-border">
        <SidebarHeader className="px-3 py-4">
          <Link
            href="/"
            aria-label="Таксі Сервіс — на головну"
            className="flex items-center gap-2 px-1 group-data-[collapsible=icon]:justify-center"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-extrabold text-white">
              Т
            </span>
            <span className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
              <span className="flex items-baseline gap-1">
                <span className="font-heading text-lg font-extrabold tracking-[-0.04em]">
                  Таксі
                </span>
                <span
                  aria-hidden="true"
                  className="size-1.5 self-center rounded-full bg-brand"
                />
                <span className="text-xs font-semibold text-muted-foreground">
                  Сервіс
                </span>
              </span>
              <span className="mt-0.5 truncate text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                {roleLabel}
              </span>
            </span>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Розділи</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {items.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={activeItem?.href === item.href}
                      tooltip={item.label}
                      size="lg"
                      render={<Link href={item.href} />}
                      className="rounded-xl data-active:bg-brand-soft data-active:text-brand"
                    >
                      <item.icon className="size-4.5" strokeWidth={1.8} />
                      <span className="font-medium group-data-[collapsible=icon]:hidden">
                        {item.label}
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-border p-2">
          <UserMenu user={user} roleLabel={roleLabel} />
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-w-0 bg-surface">
        <TopBar roleLabel={roleLabel} user={user} items={items} />
        <div className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-9">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
