"use client";

import { useTranslations } from "next-intl";

import type { SecurityCheckQueueItem } from "@/features/dashboard/types/dashboard.types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SecurityCheckQueueListProps {
  items: SecurityCheckQueueItem[];
}

function SecurityCheckQueueList({ items }: SecurityCheckQueueListProps) {
  const t = useTranslations("dashboard.securityStatus");

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{item.candidateName}</p>
            <p className="text-xs text-muted-foreground">{item.position}</p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "text-xs font-medium tabular-nums",
                item.waitingDays >= 10 ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {item.waitingDays}d
            </span>
            <Badge
              variant={item.status === "escalated" ? "destructive" : "secondary"}
              size="sm"
            >
              {t(item.status)}
            </Badge>
          </div>
        </li>
      ))}
    </ul>
  );
}

export { SecurityCheckQueueList };
