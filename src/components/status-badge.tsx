"use client";

import { Badge } from "@/components/ui/badge";
import { isOrderStatus, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/orders";
import { cn } from "@/lib/utils";

const statusStyles: Record<OrderStatus, string> = {
  new: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  assigned: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  arrived: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300",
  in_progress:
    "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
  completed:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  cancelled:
    "bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive",
};

export function StatusBadge({ status }: { status: string }) {
  if (!isOrderStatus(status)) {
    return <Badge variant="outline">{status}</Badge>;
  }

  return (
    <Badge variant="outline" className={cn("border-transparent", statusStyles[status])}>
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}
