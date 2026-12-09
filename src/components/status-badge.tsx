import { Badge } from "@/components/ui/badge";
import {
  isOrderStatus,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders";
import { cn } from "@/lib/utils";

const statusStyles: Record<OrderStatus, string> = {
  new: "bg-warning-soft text-warning",
  assigned: "bg-brand-soft text-brand",
  arrived: "bg-info-soft text-info",
  in_progress: "bg-violet-soft text-violet",
  completed: "bg-success-soft text-success",
  cancelled: "bg-danger-soft text-danger",
};

export function StatusBadge({ status }: { status: string }) {
  if (!isOrderStatus(status)) {
    return <Badge variant="outline">{status}</Badge>;
  }

  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 border-transparent px-2.5 py-1", statusStyles[status])}
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-current"
      />
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}
