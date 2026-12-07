"use client";

import type { ManagedUserStatus } from "@/features/users/types/user.types";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<ManagedUserStatus, string> = {
  active: "border-success/30 bg-success/10 text-success",
  inactive: "border-muted-foreground/20 bg-muted/40 text-muted-foreground",
  pending: "border-warning/30 bg-warning/10 text-warning",
};

interface UserStatusBadgeProps {
  status: ManagedUserStatus;
  className?: string;
}

function UserStatusBadge({ status, className }: UserStatusBadgeProps) {
  const t = useTranslations("filters.status");

  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md px-2 py-0.5 text-[11px] font-medium",
        STATUS_STYLES[status],
        className
      )}
    >
      {t(status)}
    </Badge>
  );
}

export { UserStatusBadge };
