"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { RecruiterWorkloadItem } from "@/features/dashboard/types/dashboard.types";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

interface RecruiterWorkloadListProps {
  items: RecruiterWorkloadItem[];
}

function RecruiterWorkloadList({ items }: RecruiterWorkloadListProps) {
  const t = useTranslations("dashboard.sections.recruiterWorkload");

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3"
        >
          <Avatar className="size-9 rounded-lg">
            <AvatarFallback
              className={cn("rounded-lg text-xs font-semibold text-white", item.avatarColor)}
            >
              {item.initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
            <p className="text-xs text-muted-foreground">
              {item.activeCandidates} {t("candidates")} · {item.openTasks} {t("tasks")}
              {item.assignedApplications
                ? ` · ${item.assignedApplications} ${t("applications")}`
                : ""}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-semibold tabular-nums text-foreground">
              {item.interviewsToday}
            </p>
            <p className="text-xs text-muted-foreground">{t("interviews")}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export { RecruiterWorkloadList };
