import { LoginForm } from "./login-form";

export const metadata = { title: "Вхід — Таксі Сервіс" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="w-full max-w-md">
      <div className="rounded-3xl border border-border bg-white p-6 shadow-[0_28px_90px_-56px_rgba(15,27,61,0.45)] sm:p-9">
        <p className="eyebrow">Кабінет</p>
        <h1 className="display-3 mt-3">Вхід у кабінет</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Увійдіть, щоб керувати замовленнями, стежити за статусом поїздки та
          переглядати історію.
        </p>

        <div className="mt-7">
          <LoginForm callbackUrl={params.callbackUrl} />
        </div>
      </div>
    </div>
  );
}
