"use client";

import { useTranslations } from "next-intl";

import type { DocumentSlotStatus } from "@/features/candidates/types/candidate.types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface DocumentStatusBadgeProps {
  status: DocumentSlotStatus;
  className?: string;
}

function DocumentStatusBadge({ status, className }: DocumentStatusBadgeProps) {
  const t = useTranslations("candidates.documents.status");

  const styles: Record<DocumentSlotStatus, string> = {
    uploaded: "border-success/30 bg-success/10 text-success",
    missing: "border-destructive/30 bg-destructive/10 text-destructive",
    pending: "border-warning/30 bg-warning/10 text-warning",
  };

  return (
    <Badge
      variant="outline"
      className={cn("rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", styles[status], className)}
    >
      {t(status)}
    </Badge>
  );
}

export { DocumentStatusBadge };
