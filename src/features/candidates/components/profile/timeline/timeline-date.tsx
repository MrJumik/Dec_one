import { formatActivityDate } from "@/features/candidates/utils/activity-timeline-mock";
import { cn } from "@/lib/utils";

interface TimelineDateProps {
  date: string;
  time: string;
  className?: string;
}

function TimelineDate({ date, time, className }: TimelineDateProps) {
  return (
    <div className={cn("shrink-0 text-right", className)}>
      <time className="block text-xs font-medium tabular-nums text-foreground">
        {formatActivityDate(date)}
      </time>
      <time className="mt-0.5 block text-[11px] tabular-nums text-muted-foreground">
        {time}
      </time>
    </div>
  );
}

export { TimelineDate };
