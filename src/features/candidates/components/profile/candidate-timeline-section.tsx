"use client";

import { format, parseISO } from "date-fns";

import type { CandidateTimelineEvent } from "@/features/candidates/types/candidate.types";
import { cn } from "@/lib/utils";

interface CandidateTimelineSectionProps {
  events: CandidateTimelineEvent[];
  className?: string;
}

function CandidateTimelineSection({ events, className }: CandidateTimelineSectionProps) {
  return (
    <div className={cn("space-y-0", className)}>
      {events.map((event, index) => (
        <div key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
          {index < events.length - 1 && (
            <span
              className="absolute top-8 left-[11px] h-[calc(100%-8px)] w-px bg-border"
              aria-hidden
            />
          )}
          <div className="relative z-10 mt-1 size-[22px] shrink-0 rounded-full border-2 border-primary/30 bg-primary/15">
            <span className="absolute inset-1 rounded-full bg-primary" aria-hidden />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="text-sm font-medium text-foreground">{event.title}</p>
              <time className="text-xs text-muted-foreground">
                {format(parseISO(event.date), "MMM d, yyyy")}
              </time>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{event.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export { CandidateTimelineSection };
