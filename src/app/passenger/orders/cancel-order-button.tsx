"use client";

import { useState } from "react";

import { cancelOrder } from "@/app/passenger/actions";
import { ConfirmActionDialog } from "@/components/admin/row-actions";
import { Button } from "@/components/ui/button";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
        Скасувати
      </Button>
      <ConfirmActionDialog
        open={open}
        onOpenChange={setOpen}
        title="Скасувати замовлення?"
        description="Поїздку буде скасовано. Цю дію не можна відмінити."
        confirmLabel="Скасувати замовлення"
        pendingLabel="Скасовуємо…"
        destructive
        action={() => cancelOrder(orderId)}
      />
    </>
  );
}
