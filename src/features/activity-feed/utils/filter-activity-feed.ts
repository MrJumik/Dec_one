import type {
  ActivityFeedEvent,
  ActivityFeedFiltersState,
} from "@/features/activity-feed/types/activity-feed.types";

function isWithinDateFilter(timestamp: number, dateFilter: ActivityFeedFiltersState["date"]): boolean {
  if (dateFilter === "all") return true;

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  switch (dateFilter) {
    case "today":
      return now - timestamp <= dayMs;
    case "week":
      return now - timestamp <= 7 * dayMs;
    case "month":
      return now - timestamp <= 30 * dayMs;
    default:
      return true;
  }
}

function filterActivityFeed(
  events: ActivityFeedEvent[],
  filters: ActivityFeedFiltersState
): ActivityFeedEvent[] {
  return events
    .filter((event) => {
      if (filters.userId !== "all" && event.userId !== filters.userId) return false;
      if (filters.eventType !== "all" && event.type !== filters.eventType) return false;
      if (!isWithinDateFilter(event.timestamp, filters.date)) return false;
      return true;
    })
    .sort((a, b) => b.timestamp - a.timestamp);
}

function getActivityFeedUsers(events: ActivityFeedEvent[]): { id: string; name: string }[] {
  const map = new Map<string, string>();
  for (const event of events) {
    map.set(event.userId, event.userName);
  }
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
}

export { filterActivityFeed, getActivityFeedUsers };
