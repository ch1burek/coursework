"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { changeOrderStatus } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { isCancellableOrderStatus } from "@/lib/orders";

export function AdminOrderActions({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const canCancel = isCancellableOrderStatus(status);
  const canComplete = status === "in_progress";

  if (!canCancel && !canComplete) {
    return <span className="text-muted-foreground">—</span>;
  }

  function handleClick(nextStatus: "cancelled" | "completed") {
    const question =
      nextStatus === "cancelled"
        ? "Скасувати це замовлення?"
        : "Позначити поїздку як завершену?";

    if (!window.confirm(question)) {
      return;
    }

    startTransition(async () => {
      const result = await changeOrderStatus({ orderId, status: nextStatus });

      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="flex justify-end gap-2">
      {canComplete && (
        <Button
          size="sm"
          disabled={isPending}
          onClick={() => handleClick("completed")}
        >
          {isPending ? "Оновлюємо…" : "Завершити"}
        </Button>
      )}
      {canCancel && (
        <Button
          variant="destructive"
          size="sm"
          disabled={isPending}
          onClick={() => handleClick("cancelled")}
        >
          {isPending ? "Скасовуємо…" : "Скасувати"}
        </Button>
      )}
    </div>
  );
}
