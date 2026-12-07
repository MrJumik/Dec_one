"use client";

import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { XRayResultStatus } from "@/features/xray/types/xray.types";

interface SourceBadgeProps {
  label: string;
  status: XRayResultStatus;
  compact?: boolean;
}

export function SourceBadge({ label, status, compact = false }: SourceBadgeProps) {
  const t = useTranslations("xray.status");
  const variant =
    status === "live"
      ? "success"
      : status === "generated"
        ? "warning"
        : status === "unavailable"
          ? "destructive"
          : "secondary";
  const initial = label.slice(0, 1).toUpperCase();

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Badge variant={variant}>
        <span className="inline-flex size-5 items-center justify-center rounded bg-primary/15 text-[10px] font-semibold text-primary">
          {initial}
        </span>
        {label}
      </Badge>
      {status === "generated" ? (
        <Badge variant="warning">⚠ {t("generated")}</Badge>
      ) : compact ? null : (
        <span className="text-xs text-muted-foreground">{t(status)}</span>
      )}
    </div>
  );
}
