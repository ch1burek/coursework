import Link from "next/link";

const footerLinks = [
  { href: "/#tariffs", label: "Тарифи" },
  { href: "/#cities", label: "Де працюємо" },
  { href: "/#drivers", label: "Водіям" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
        <div className="max-w-sm">
          <Link
            href="/"
            aria-label="Таксі Сервіс — на головну"
            className="inline-flex items-baseline gap-1.5"
          >
            <span className="font-heading text-xl font-extrabold tracking-[-0.04em]">
              Таксі
            </span>
            <span
              aria-hidden="true"
              className="size-1.5 self-center rounded-full bg-brand"
            />
            <span className="text-sm font-semibold text-muted-foreground">
              Сервіс
            </span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Поїздки містом з фіксованою ціною та автоматичним підбором водія.
          </p>
        </div>

        <nav aria-label="Навігація у підвалі" className="flex flex-col gap-2">
          <p className="mb-1 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Навігація
          </p>
          {footerLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col gap-2">
          <p className="mb-1 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Про проєкт
          </p>
          <p className="text-sm text-muted-foreground">Навчальний проєкт</p>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Таксі Сервіс
          </p>
        </div>
      </div>
    </footer>
  );
}
