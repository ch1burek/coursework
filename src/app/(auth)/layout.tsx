import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { BrandLink } from "@/components/brand-link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-surface">
      <div
        aria-hidden="true"
        className="soft-grid pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(58%_52%_at_50%_38%,black,transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[30rem] w-[46rem] -translate-x-1/2 rounded-full bg-brand-soft opacity-80 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 right-[-10%] size-[28rem] rounded-full bg-white blur-3xl"
      />

      <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <BrandLink />
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-white/80 px-4 py-2 text-sm font-medium text-muted-foreground backdrop-blur transition-colors hover:border-brand/30 hover:text-brand"
        >
          <ArrowLeft className="size-4" />
          На головну
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-8 sm:py-12">
        {children}
      </main>

      <footer className="relative z-10 px-5 pb-7 text-center text-xs text-muted-foreground sm:px-8">
        Таксі Сервіс — поїздки містом з автоматичним підбором водія
      </footer>
    </div>
  );
}
