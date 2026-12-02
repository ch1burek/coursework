import Link from "next/link";

import { RegisterForm } from "./register-form";

export const metadata = { title: "Реєстрація — Таксі Сервіс" };

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-lg">
        <Link
          href="/"
          className="mb-6 block text-center font-heading text-xl font-semibold"
        >
          Таксі Сервіс
        </Link>
        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10 sm:p-8">
          <h1 className="font-heading text-2xl font-semibold">
            Реєстрація пасажира
          </h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">
            Створіть акаунт, щоб замовляти поїздки.
          </p>
          <RegisterForm />
        </div>
      </div>
    </main>
  );
}
