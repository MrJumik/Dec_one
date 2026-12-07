"use client";

import {
  CalendarIcon,
  FileCheckIcon,
  SendIcon,
  ShieldCheckIcon,
  UserPlusIcon,
} from "lucide-react";

import type { ActivityEntry, ActivityType } from "@/features/dashboard/types/dashboard.types";
import { cn } from "@/lib/utils";

const activityConfig: Record<
  ActivityType,
  { icon: typeof UserPlusIcon; colorClass: string }
> = {
  candidate_created: { icon: UserPlusIcon, colorClass: "bg-info/15 text-info" },
  interview_scheduled: { icon: CalendarIcon, colorClass: "bg-[#a855f7]/15 text-[#a855f7]" },
  sb_started: { icon: ShieldCheckIcon, colorClass: "bg-warning/15 text-warning" },
  sb_approved: { icon: FileCheckIcon, colorClass: "bg-success/15 text-success" },
  offer_sent: { icon: SendIcon, colorClass: "bg-primary/15 text-primary" },
};

interface ActivityItemProps {
  activity: ActivityEntry;
  isLast?: boolean;
}

function ActivityItem({ activity, isLast = false }: ActivityItemProps) {
  const config = activityConfig[activity.type];
  const Icon = config.icon;

  return (
    <div className="relative flex gap-4 pb-6 last:pb-0">
      {!isLast && (
        <span
          className="absolute top-9 left-[15px] h-[calc(100%-12px)] w-px bg-border"
          aria-hidden
        />
      )}

      <div
        className={cn(
          "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full",
          config.colorClass
        )}
      >
        <Icon className="size-3.5" aria-hidden />
      </div>

      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-foreground">{activity.title}</p>
          <time className="shrink-0 text-xs font-normal text-muted-foreground">
            {activity.time}
          </time>
        </div>
        <p className="mt-0.5 text-sm font-normal text-muted-foreground">
          {activity.description}
        </p>
      </div>
    </div>
  );
}

export { ActivityItem };
