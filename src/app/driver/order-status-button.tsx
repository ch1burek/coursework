"use client";

import { Flag, Navigation, Play, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { advanceOrderStatus } from "@/app/driver/actions";
import { Button } from "@/components/ui/button";
import { DRIVER_STATUS_LABELS, type OrderStatus } from "@/lib/orders";

const STATUS_ICONS: Partial<Record<OrderStatus, LucideIcon>> = {
  assigned: Navigation,
  arrived: Play,
  in_progress: Flag,
};

export function OrderStatusButton({
  orderId,
  status,
  className,
}: {
  orderId: string;
  status: OrderStatus;
  className?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const label = DRIVER_STATUS_LABELS[status];
  const Icon = STATUS_ICONS[status];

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
    <Button
      onClick={handleClick}
      disabled={isPending}
      size="lg"
      className={className}
    >
      {Icon && <Icon />}
      {isPending ? "Оновлюємо…" : label}
    </Button>
  );
}
