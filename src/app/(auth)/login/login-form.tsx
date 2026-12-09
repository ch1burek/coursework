"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, getSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, type LoginInput } from "@/lib/validations";

function roleRoot(role: string | undefined) {
  return role === "admin"
    ? "/admin"
    : role === "driver"
      ? "/driver"
      : "/passenger";
}

// Повертаємо callbackUrl лише якщо це внутрішній шлях у межах кабінету ролі.
function safeCallbackUrl(
  callbackUrl: string | undefined,
  role: string | undefined
) {
  if (
    !callbackUrl ||
    !callbackUrl.startsWith("/") ||
    callbackUrl.startsWith("//")
  ) {
    return null;
  }

  const root = roleRoot(role);

  if (
    callbackUrl === root ||
    callbackUrl.startsWith(`${root}/`) ||
    callbackUrl.startsWith(`${root}?`) ||
    callbackUrl.startsWith(`${root}#`)
  ) {
    return callbackUrl;
  }

  return null;
}

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const router = useRouter();
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });

    if (!result || result.error) {
      toast.error("Невірна електронна пошта або пароль");
      return;
    }

    const session = await getSession();
    const role = session?.user?.role;
    const destination =
      safeCallbackUrl(callbackUrl, role) ?? roleRoot(role);

    toast.success("Вітаємо!");
    router.push(destination);
    router.refresh();
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
      noValidate
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Електронна пошта</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...form.register("email")}
        />
        {form.formState.errors.email && (
          <p className="text-sm text-destructive">
            {form.formState.errors.email.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Пароль</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••"
          {...form.register("password")}
        />
        {form.formState.errors.password && (
          <p className="text-sm text-destructive">
            {form.formState.errors.password.message}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Входимо…" : "Увійти"}
      </Button>

      <p className="border-t border-border pt-5 text-center text-sm text-muted-foreground">
        Ще немає акаунта?{" "}
        <Link
          href="/register"
          className="font-semibold text-brand transition-colors hover:text-brand/80"
        >
          Зареєструватися
        </Link>
      </p>
    </form>
  );
}
