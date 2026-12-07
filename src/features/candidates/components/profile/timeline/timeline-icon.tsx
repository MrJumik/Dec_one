import type { LucideIcon } from "lucide-react";

import {
  ACTIVITY_TIMELINE_EVENT_CONFIG,
  ACTIVITY_TIMELINE_EVENT_ICONS,
  ACTIVITY_TIMELINE_TONE_STYLES,
} from "@/features/candidates/constants/activity-timeline-config";
import type {
  ActivityTimelineEventType,
  ActivityTimelineTone,
} from "@/features/candidates/types/activity-timeline.types";
import { cn } from "@/lib/utils";

interface TimelineIconProps {
  type: ActivityTimelineEventType;
  tone: ActivityTimelineTone;
  className?: string;
}

function TimelineIcon({ type, tone, className }: TimelineIconProps) {
  const toneStyles = ACTIVITY_TIMELINE_TONE_STYLES[tone];
  const eventConfig = ACTIVITY_TIMELINE_EVENT_CONFIG[type];
  const Icon: LucideIcon = ACTIVITY_TIMELINE_EVENT_ICONS[type] ?? eventConfig.icon;

  return (
    <div
      className={cn(
        "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full ring-4 ring-background",
        toneStyles.icon.className,
        toneStyles.icon.ringClassName,
        className
      )}
    >
      <Icon className="size-4" aria-hidden />
    </div>
  );
}

export { TimelineIcon };
