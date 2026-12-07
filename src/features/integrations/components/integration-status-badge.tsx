"use client";

import { formatDistanceToNow } from "date-fns";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { IntegrationConnectionStatus } from "@/features/integrations/types/integration.types";
import { cn } from "@/lib/utils";

interface IntegrationStatusBadgeProps {
  status: IntegrationConnectionStatus;
  className?: string;
}

function IntegrationStatusBadge({ status, className }: IntegrationStatusBadgeProps) {
  const t = useTranslations("integrations.status");

  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-lg px-2.5 py-0.5 text-xs font-medium",
        status === "connected"
          ? "border-success/30 bg-success/10 text-success"
          : "border-border bg-muted/40 text-muted-foreground",
        className
      )}
    >
      {status === "connected" ? t("connected") : t("notConnected")}
    </Badge>
  );
}

function useFormattedLastSync(lastSyncAt: string | null): string {
  const t = useTranslations("integrations");

  if (!lastSyncAt) {
    return t("neverSynced");
  }

  const date = new Date(lastSyncAt);
  if (Number.isNaN(date.getTime())) {
    return t("neverSynced");
  }

  return formatDistanceToNow(date, { addSuffix: true });
}

export { IntegrationStatusBadge, useFormattedLastSync };
