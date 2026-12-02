"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { cancelOrder } from "@/app/passenger/actions";
import { Button } from "@/components/ui/button";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleCancel() {
    if (!window.confirm("Скасувати це замовлення?")) {
      return;
    }

    startTransition(async () => {
      const result = await cancelOrder(orderId);

      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <Button
      variant="destructive"
      size="sm"
      disabled={isPending}
      onClick={handleCancel}
    >
      {isPending ? "Скасовуємо…" : "Скасувати"}
    </Button>
  );
}
