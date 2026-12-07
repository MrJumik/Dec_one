import { ACTIVITY_TIMELINE_EVENT_FILTER } from "@/features/candidates/constants/activity-timeline-config";
import type {
  ActivityTimelineEvent,
  ActivityTimelineFilter,
} from "@/features/candidates/types/activity-timeline.types";

function sortTimelineNewestFirst(events: ActivityTimelineEvent[]): ActivityTimelineEvent[] {
  return [...events].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

function filterTimelineByCategory(
  events: ActivityTimelineEvent[],
  filter: ActivityTimelineFilter
): ActivityTimelineEvent[] {
  if (filter === "all") return events;

  return events.filter(
    (event) => ACTIVITY_TIMELINE_EVENT_FILTER[event.type] === filter
  );
}

function searchTimelineEvents(
  events: ActivityTimelineEvent[],
  query: string
): ActivityTimelineEvent[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return events;

  return events.filter((event) => {
    const haystack = [event.title, event.description, event.user, event.time]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalized);
  });
}

function applyTimelineFilters(
  events: ActivityTimelineEvent[],
  filter: ActivityTimelineFilter,
  query: string
): ActivityTimelineEvent[] {
  const byCategory = filterTimelineByCategory(events, filter);
  const bySearch = searchTimelineEvents(byCategory, query);
  return sortTimelineNewestFirst(bySearch);
}

export {
  applyTimelineFilters,
  filterTimelineByCategory,
  searchTimelineEvents,
  sortTimelineNewestFirst,
};
