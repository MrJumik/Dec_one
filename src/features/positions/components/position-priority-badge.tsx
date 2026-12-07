"use client";

import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import type { PositionPriority } from "@/features/positions/types/position.types";
import { cn } from "@/lib/utils";

const priorityStyles: Record<PositionPriority, { className: string }> = {
  critical: {
    className: "border-destructive/30 bg-destructive/15 text-destructive",
  },
  high: {
    className: "border-primary/30 bg-primary/15 text-primary",
  },
  medium: {
    className: "border-warning/30 bg-warning/15 text-warning",
  },
  low: {
    className: "border-muted-foreground/30 bg-muted/30 text-muted-foreground",
  },
};

interface PositionPriorityBadgeProps {
  priority: PositionPriority;
  size?: "default" | "sm" | "lg";
  className?: string;
}

function PositionPriorityBadge({
  priority,
  size = "default",
  className,
}: PositionPriorityBadgeProps) {
  const t = useTranslations("positions.priority");
  const config = priorityStyles[priority];

  return (
    <Badge
      variant="outline"
      size={size}
      className={cn("font-medium", config.className, className)}
    >
      {t(priority)}
    </Badge>
  );
}

export { PositionPriorityBadge, priorityStyles as priorityConfig };
