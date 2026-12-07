"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ActivityIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { ActivityFeedFilters } from "@/features/activity-feed/components/activity-feed-filters";
import { ActivityFeedItem } from "@/features/activity-feed/components/activity-feed-item";
import { useActivityFeedStore } from "@/features/activity-feed/stores/activity-feed.store";
import { DEFAULT_ACTIVITY_FEED_FILTERS } from "@/features/activity-feed/types/activity-feed.types";
import {
  filterActivityFeed,
  getActivityFeedUsers,
} from "@/features/activity-feed/utils/filter-activity-feed";
import { fadeIn } from "@/lib/motion/presets";

function ActivityFeedPage() {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("commandCenter.activityFeed");
  const [filters, setFilters] = useState(DEFAULT_ACTIVITY_FEED_FILTERS);
  const events = useActivityFeedStore((state) => state.events);

  const users = useMemo(() => getActivityFeedUsers(events), [events]);

  const filteredEvents = useMemo(
    () => filterActivityFeed(events, filters),
    [events, filters]
  );

  return (
    <motion.div
      className="mx-auto max-w-4xl space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex items-start gap-3">
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/12 text-primary">
          <ActivityIcon className="size-5" aria-hidden />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card/60 p-4 backdrop-blur-sm">
        <ActivityFeedFilters filters={filters} users={users} onChange={setFilters} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/80 backdrop-blur-sm">
        {filteredEvents.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-foreground">{t("empty.title")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("empty.description")}</p>
          </div>
        ) : (
          <ul>
            {filteredEvents.map((event, index) => (
              <ActivityFeedItem
                key={event.id}
                event={event}
                isLast={index === filteredEvents.length - 1}
              />
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
}

export { ActivityFeedPage };
