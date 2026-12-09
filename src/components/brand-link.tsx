import Link from "next/link";

import { cn } from "@/lib/utils";

export function BrandLink({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Таксі Сервіс — на головну"
      className={cn("group flex items-baseline gap-1.5", className)}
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
  );
}
