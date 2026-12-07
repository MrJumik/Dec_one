"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Timeline } from "@/features/candidates/components/profile/timeline/timeline";
import { TimelineEmptyState } from "@/features/candidates/components/profile/timeline/timeline-empty-state";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import {
  ACTIVITY_TIMELINE_FILTERS,
  ACTIVITY_TIMELINE_VISIBLE_COUNT,
} from "@/features/candidates/constants/activity-timeline-config";
import type { ActivityTimelineFilter } from "@/features/candidates/types/activity-timeline.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { applyTimelineFilters } from "@/features/candidates/utils/activity-timeline-filters";

interface ActivityTimelineSectionProps {
  candidate: Candidate;
}

function ActivityTimelineSection({ candidate }: ActivityTimelineSectionProps) {
  const t = useTranslations("candidates.timeline");
  const [filter, setFilter] = useState<ActivityTimelineFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [insertedEventId, setInsertedEventId] = useState<string | null>(null);
  const previousTopEventId = useRef<string | undefined>(candidate.activityTimeline?.[0]?.id);

  useEffect(() => {
    const topEventId = candidate.activityTimeline?.[0]?.id;
    if (topEventId && topEventId !== previousTopEventId.current) {
      setInsertedEventId(topEventId);
      previousTopEventId.current = topEventId;
      setExpanded(false);
    }
  }, [candidate.activityTimeline]);

  const allEvents = useMemo(
    () => candidate.activityTimeline ?? [],
    [candidate.activityTimeline]
  );

  const filteredEvents = useMemo(
    () => applyTimelineFilters(allEvents, filter, searchQuery),
    [allEvents, filter, searchQuery]
  );

  const visibleEvents = useMemo(() => {
    if (expanded) return filteredEvents;
    return filteredEvents.slice(0, ACTIVITY_TIMELINE_VISIBLE_COUNT);
  }, [expanded, filteredEvents]);

  const canToggleVisibility = filteredEvents.length > ACTIVITY_TIMELINE_VISIBLE_COUNT;
  const hasResults = filteredEvents.length > 0;

  const handleFilterChange = (value: string) => {
    setFilter(value as ActivityTimelineFilter);
    setExpanded(false);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setExpanded(false);
  };

  return (
    <ProfileSection title={t("title")} description={t("description")}>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={filter} onValueChange={handleFilterChange}>
            <TabsList className="h-9 w-full justify-start overflow-x-auto bg-muted/60 sm:w-auto">
              {ACTIVITY_TIMELINE_FILTERS.map((item) => (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  className="shrink-0 rounded-md px-3 text-xs sm:text-sm"
                >
                  {t(`filters.${item.id}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="relative w-full sm:max-w-xs">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchAria")}
              className="h-9 rounded-xl bg-muted/20 pl-9 text-sm"
            />
          </div>
        </div>

        {!hasResults ? (
          <TimelineEmptyState />
        ) : (
          <>
            <Timeline events={visibleEvents} insertedEventId={insertedEventId} />
            {canToggleVisibility && (
              <div className="flex justify-center pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-xl text-sm font-medium"
                  onClick={() => setExpanded((current) => !current)}
                >
                  {expanded ? t("showLess") : t("showMore")}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </ProfileSection>
  );
}

export { ActivityTimelineSection };
