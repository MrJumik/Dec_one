"use client";

import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import type { PositionStatus } from "@/features/positions/types/position.types";
import { cn } from "@/lib/utils";

const statusStyles: Record<PositionStatus, { className: string }> = {
  draft: {
    className: "border-muted-foreground/30 bg-muted/30 text-muted-foreground",
  },
  active: {
    className: "border-success/30 bg-success/15 text-success",
  },
  paused: {
    className: "border-warning/30 bg-warning/15 text-warning",
  },
  closed: {
    className: "border-destructive/30 bg-destructive/15 text-destructive",
  },
};

interface PositionStatusBadgeProps {
  status: PositionStatus;
  size?: "default" | "sm" | "lg";
  className?: string;
}

function PositionStatusBadge({
  status,
  size = "default",
  className,
}: PositionStatusBadgeProps) {
  const t = useTranslations("positions.status");
  const config = statusStyles[status];

  return (
    <Badge
      variant="outline"
      size={size}
      className={cn("font-medium", config.className, className)}
    >
      {t(status)}
    </Badge>
  );
}

export { PositionStatusBadge, statusStyles as statusConfig };
