"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { setOnlineStatus } from "@/app/driver/actions";
import { Switch } from "@/components/ui/switch";

export function OnlineToggle({ isOnline }: { isOnline: boolean }) {
  return <OnlineToggleInner key={String(isOnline)} isOnline={isOnline} />;
}

function OnlineToggleInner({ isOnline }: { isOnline: boolean }) {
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
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium">
        {checked ? "Онлайн" : "Офлайн"}
      </span>
      <Switch
        checked={checked}
        disabled={isPending}
        onCheckedChange={handleChange}
        aria-label="Перемикач онлайн-статусу"
      />
    </div>
  );
}
