"use client";

import { CalendarIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { UpcomingInterview } from "@/features/dashboard/types/dashboard.types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TodaysInterviewsListProps {
  interviews: UpcomingInterview[];
  className?: string;
}

function TodaysInterviewsList({ interviews, className }: TodaysInterviewsListProps) {
  const t = useTranslations("dashboard.interviewStatus");

  return (
    <ul className={cn("space-y-2", className)}>
      {interviews.map((interview) => (
        <li
          key={interview.id}
          className="flex items-start gap-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3 transition-colors hover:border-border hover:bg-card/60"
        >
          <div className="flex size-9 shrink-0 flex-col items-center justify-center rounded-lg bg-[#a855f7]/10 text-[#a855f7]">
            <CalendarIcon className="size-3.5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {interview.time}
              </span>
              <Badge
                variant={
                  interview.status === "completed"
                    ? "secondary"
                    : interview.status === "in_progress"
                      ? "default"
                      : interview.status === "cancelled"
                        ? "destructive"
                        : "outline"
                }
                size="sm"
              >
                {t(interview.status)}
              </Badge>
            </div>
            <p className="text-sm font-medium text-foreground">{interview.candidateName}</p>
            <p className="truncate text-xs text-muted-foreground">{interview.position}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export { TodaysInterviewsList };
