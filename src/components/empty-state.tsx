import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact
          ? "gap-3 py-8"
          : "gap-4 rounded-2xl border border-dashed border-border bg-white px-6 py-12",
        className
      )}
    >
      {Icon && (
        <div
          className={cn(
            "flex items-center justify-center rounded-full bg-brand-soft text-brand",
            compact ? "size-10" : "size-14"
          )}
        >
          <Icon className={compact ? "size-4.5" : "size-6"} strokeWidth={1.8} />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <p
          className={cn(
            "font-semibold tracking-[-0.01em]",
            compact ? "text-sm" : "text-base"
          )}
        >
          {title}
        </p>
        {description && (
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
