"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { setOnlineStatus } from "@/app/driver/actions";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function OnlineToggle({
  isOnline,
  className,
}: {
  isOnline: boolean;
  className?: string;
}) {
  return (
    <OnlineToggleInner
      key={String(isOnline)}
      isOnline={isOnline}
      className={className}
    />
  );
}

function OnlineToggleInner({
  isOnline,
  className,
}: {
  isOnline: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [checked, setChecked] = useState(isOnline);
  const [isPending, startTransition] = useTransition();

  function handleChange(nextValue: boolean) {
    setChecked(nextValue);

    startTransition(async () => {
      const result = await setOnlineStatus(nextValue);

      if (result.ok) {
        toast.success(result.message);
        router.refresh();
        return;
      }

      setChecked(isOnline);
      toast.error(result.message);
    });
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 sm:justify-start",
        className
      )}
    >
      <span
        className={cn(
          "text-sm font-semibold transition-colors",
          checked ? "text-brand" : "text-muted-foreground"
        )}
      >
        {checked ? "Онлайн" : "Офлайн"}
      </span>
      <Switch
        size="lg"
        checked={checked}
        disabled={isPending}
        onCheckedChange={handleChange}
        aria-label="Перемикач онлайн-статусу"
      />
    </div>
  );
}
