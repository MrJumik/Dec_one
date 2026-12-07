"use client";

import { TimelineItem } from "@/features/candidates/components/profile/timeline/timeline-item";
import type { ActivityTimelineEvent } from "@/features/candidates/types/activity-timeline.types";
import { cn } from "@/lib/utils";

interface TimelineProps {
  events: ActivityTimelineEvent[];
  insertedEventId?: string | null;
  className?: string;
}

function Timeline({ events, insertedEventId, className }: TimelineProps) {
  return (
    <div className={cn("relative", className)}>
      <span
        className="absolute top-0 bottom-0 left-5 w-px -translate-x-1/2 bg-border/80"
        aria-hidden
      />
      <div className="space-y-0">
        {events.map((event) => (
          <TimelineItem
            key={event.id}
            event={event}
            isInserted={event.id === insertedEventId}
          />
        ))}
      </div>
    </div>
  );
}

export { Timeline };
