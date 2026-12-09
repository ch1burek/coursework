"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";

import { changeOrderStatus } from "@/app/admin/actions";
import {
  ConfirmActionDialog,
  RowActionsMenu,
  type RowAction,
} from "@/components/admin/row-actions";
import { isCancellableOrderStatus } from "@/lib/orders";

export function AdminOrderActions({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const [completeOpen, setCompleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const canCancel = isCancellableOrderStatus(status);
  const canComplete = status === "in_progress";

  if (!canCancel && !canComplete) {
    return <span className="text-muted-foreground">—</span>;
  }

  const actions: RowAction[] = [];

  if (canComplete) {
    actions.push({
      label: "Завершити поїздку",
      icon: CheckCircle2,
      onSelect: () => setCompleteOpen(true),
    });
  }

  if (canCancel) {
    actions.push({
      label: "Скасувати замовлення",
      icon: XCircle,
      variant: "destructive",
      onSelect: () => setCancelOpen(true),
    });
  }

  return (
    <>
      <RowActionsMenu actions={actions} label="Дії із замовленням" />

      {canComplete && (
        <ConfirmActionDialog
          open={completeOpen}
          onOpenChange={setCompleteOpen}
          title="Позначити поїздку як завершену?"
          description="Пасажир і водій побачать, що поїздку завершено. Скасувати цю дію неможливо."
          confirmLabel="Завершити поїздку"
          pendingLabel="Завершуємо…"
          action={() => changeOrderStatus({ orderId, status: "completed" })}
        />
      )}

      {canCancel && (
        <ConfirmActionDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          title="Скасувати це замовлення?"
          description="Замовлення отримає статус «Скасовано». Скасувати можна лише до початку поїздки."
          confirmLabel="Скасувати замовлення"
          pendingLabel="Скасовуємо…"
          destructive
          action={() => changeOrderStatus({ orderId, status: "cancelled" })}
        />
      )}
    </>
  );
}
