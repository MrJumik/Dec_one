"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

import { TimelineDate } from "@/features/candidates/components/profile/timeline/timeline-date";
import { TimelineIcon } from "@/features/candidates/components/profile/timeline/timeline-icon";
import type { ActivityTimelineEvent } from "@/features/candidates/types/activity-timeline.types";
import { cn } from "@/lib/utils";

interface TimelineItemProps {
  event: ActivityTimelineEvent;
  isInserted?: boolean;
  className?: string;
}

function TimelineItem({ event, isInserted = false, className }: TimelineItemProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(ref, { once: true, margin: "-40px 0px -20px 0px" });

  const shouldAnimate = isInserted || isInView || prefersReducedMotion;

  return (
    <motion.div
      ref={ref}
      layout={!prefersReducedMotion && isInserted}
      initial={
        prefersReducedMotion
          ? false
          : isInserted
            ? { opacity: 0, y: -20, scale: 0.96 }
            : { opacity: 0, x: -12 }
      }
      animate={
        shouldAnimate
          ? { opacity: 1, y: 0, x: 0, scale: 1 }
          : isInserted
            ? { opacity: 0, y: -20, scale: 0.96 }
            : { opacity: 0, x: -12 }
      }
      transition={{
        duration: isInserted ? 0.45 : 0.35,
        ease: [0.4, 0, 0.2, 1],
      }}
      className={cn(
        "relative flex gap-4 pb-8 last:pb-0",
        isInserted && "rounded-xl bg-primary/[0.03] px-2 -mx-2",
        className
      )}
    >
      <TimelineIcon type={event.type} tone={event.tone} />

      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-foreground">{event.title}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{event.description}</p>
          </div>
          <TimelineDate date={event.date} time={event.time} className="hidden sm:block" />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xs text-muted-foreground">
            By <span className="font-medium text-foreground">{event.user}</span>
          </span>
          <TimelineDate date={event.date} time={event.time} className="sm:hidden" />
        </div>
      </div>
    </motion.div>
  );
}

export { TimelineItem };
