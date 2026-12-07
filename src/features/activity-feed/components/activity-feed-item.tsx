"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useLocale } from "next-intl";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ACTIVITY_FEED_EVENT_CONFIG } from "@/features/activity-feed/constants/activity-feed-config";
import type { ActivityFeedEvent } from "@/features/activity-feed/types/activity-feed.types";
import { useRelativeTimeLabel } from "@/hooks/use-relative-time-label";
import { cn } from "@/lib/utils";

interface ActivityFeedItemProps {
  event: ActivityFeedEvent;
  isLast?: boolean;
}

function ActivityFeedTimestamp({
  timestamp,
  locale,
}: {
  timestamp: number;
  locale: string;
}) {
  const label = useRelativeTimeLabel(timestamp, { locale });
  return <time className="shrink-0 text-xs text-muted-foreground">{label}</time>;
}

function ActivityFeedItem({ event, isLast = false }: ActivityFeedItemProps) {
  const prefersReducedMotion = useReducedMotion();
  const locale = useLocale();
  const config = ACTIVITY_FEED_EVENT_CONFIG[event.type];
  const Icon = config.icon;

  const content = (
    <div className="flex items-start gap-4">
      <Avatar className="size-10 rounded-xl">
        <AvatarFallback className={cn("rounded-xl text-xs font-semibold text-white", event.userAvatarColor)}>
          {event.userInitials}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="text-sm text-foreground">
            <span className="font-semibold">{event.userName}</span>{" "}
            <span className="text-muted-foreground">{event.action}</span>{" "}
            <span className="font-medium">{event.target}</span>
          </p>
          <ActivityFeedTimestamp timestamp={event.timestamp} locale={locale} />
        </div>
      </div>

      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl",
          config.iconClassName
        )}
      >
        <Icon className="size-4" aria-hidden />
      </div>
    </div>
  );

  return (
    <motion.li
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("relative px-5 py-4", !isLast && "border-b border-border/60")}
    >
      {event.targetHref ? (
        <Link
          href={event.targetHref}
          className="block rounded-xl outline-none transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-primary/30 -mx-2 px-2 py-1"
        >
          {content}
        </Link>
      ) : (
        content
      )}
    </motion.li>
  );
}

export { ActivityFeedItem };
