"use client";

import { format } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  Clock3Icon,
  XCircleIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import type {
  DataCenterLogEntry,
  DataCenterLogStatus,
} from "@/features/data-center/types/data-center.types";
import { cn } from "@/lib/utils";

interface DataCenterLogItemProps {
  entry: DataCenterLogEntry;
  isLast?: boolean;
}

const STATUS_CONFIG: Record<
  DataCenterLogStatus,
  { icon: typeof CheckCircle2Icon; className: string; badgeClass: string }
> = {
  success: {
    icon: CheckCircle2Icon,
    className: "bg-success/15 text-success",
    badgeClass: "border-success/30 bg-success/10 text-success",
  },
  failed: {
    icon: XCircleIcon,
    className: "bg-destructive/15 text-destructive",
    badgeClass: "border-destructive/30 bg-destructive/10 text-destructive",
  },
  warning: {
    icon: AlertTriangleIcon,
    className: "bg-warning/15 text-warning",
    badgeClass: "border-warning/30 bg-warning/10 text-warning",
  },
  pending: {
    icon: Clock3Icon,
    className: "bg-muted text-muted-foreground",
    badgeClass: "border-border bg-muted/40 text-muted-foreground",
  },
};

function DataCenterLogItem({ entry, isLast = false }: DataCenterLogItemProps) {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("dataCenter");
  const tLogs = useTranslations("dataCenter.logs");
  const config = STATUS_CONFIG[entry.status];
  const Icon = config.icon;
  const timestamp = new Date(entry.timestamp);

  return (
    <motion.li
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("relative px-5 py-4", !isLast && "border-b border-border/60")}
    >
      <div className="flex items-start gap-4">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            config.className
          )}
        >
          <Icon className="size-4" aria-hidden />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {tLogs(`actions.${entry.actionKey}`)}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("sourceLabel")}:{" "}
                <span className="font-medium text-foreground">
                  {t(`sources.${entry.source}`)}
                </span>
              </p>
            </div>
            <time
              className="shrink-0 text-xs text-muted-foreground"
              dateTime={entry.timestamp}
            >
              {format(timestamp, "PPp", { locale: undefined })}
            </time>
          </div>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-lg border px-2.5 py-0.5 text-xs font-medium",
            config.badgeClass
          )}
        >
          {tLogs(`status.${entry.status}`)}
        </span>
      </div>
    </motion.li>
  );
}

export { DataCenterLogItem };
