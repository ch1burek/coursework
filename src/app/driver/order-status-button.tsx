"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { advanceOrderStatus } from "@/app/driver/actions";
import { Button } from "@/components/ui/button";
import { DRIVER_STATUS_LABELS, type OrderStatus } from "@/lib/orders";

export function OrderStatusButton({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const label = DRIVER_STATUS_LABELS[status];

  if (!label) {
    return null;
  }

  function handleClick() {
    startTransition(async () => {
      const result = await advanceOrderStatus(orderId);

      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <Button onClick={handleClick} disabled={isPending} size="lg">
      {isPending ? "Оновлюємо…" : label}
    </Button>
  );
}
