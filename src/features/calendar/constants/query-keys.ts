import type { CalendarQuery } from "@/features/calendar/types/calendar.types";

export const calendarKeys = {
  all: ["calendar"] as const,
  meetings: () => [...calendarKeys.all, "meetings"] as const,
  list: (filter: CalendarQuery) => [...calendarKeys.meetings(), "list", filter] as const,
  detail: (id: string) => [...calendarKeys.meetings(), "detail", id] as const,
  users: () => [...calendarKeys.all, "users"] as const,
  connections: () => [...calendarKeys.all, "connections"] as const,
};
