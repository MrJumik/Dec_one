import type {
  AvailabilityStatus,
  MeetingStatus,
  MeetingType,
  ParticipantRole,
} from "@/features/calendar/types/calendar.types";

export const DEFAULT_CALENDAR_TIMEZONE = "Europe/Kyiv";

export const MEETING_TYPES: Readonly<
  Record<MeetingType, { labelKey: string; color: string }>
> = {
  initial: { labelKey: "calendar.meetingTypes.initial", color: "#2563eb" },
  technical: { labelKey: "calendar.meetingTypes.technical", color: "#7c3aed" },
  final: { labelKey: "calendar.meetingTypes.final", color: "#059669" },
  other: { labelKey: "calendar.meetingTypes.other", color: "#d97706" },
};

export const MEETING_STATUSES: Readonly<
  Record<MeetingStatus, { labelKey: string; color: string }>
> = {
  planned: { labelKey: "calendar.meetingStatuses.planned", color: "#6b7280" },
  confirmed: { labelKey: "calendar.meetingStatuses.confirmed", color: "#2563eb" },
  completed: { labelKey: "calendar.meetingStatuses.completed", color: "#059669" },
  cancelled: { labelKey: "calendar.meetingStatuses.cancelled", color: "#dc2626" },
};

export const PARTICIPANT_ROLES: Readonly<Record<ParticipantRole, string>> = {
  organizer: "calendar.participantRoles.organizer",
  recruiter: "calendar.participantRoles.recruiter",
  interviewer: "calendar.participantRoles.interviewer",
  observer: "calendar.participantRoles.observer",
  external: "calendar.participantRoles.external",
};

export const AVAILABILITY_STATUSES: Readonly<Record<AvailabilityStatus, string>> = {
  unverified: "calendar.availability.unverified",
  available: "calendar.availability.available",
  busy: "calendar.availability.busy",
  access_denied: "calendar.availability.accessDenied",
};

export const MEETING_DURATION_OPTIONS = [15, 30, 45, 60, 90] as const;

export const CALENDAR_VIEWS = ["day", "week", "month"] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export const CALENDAR_VIEW_LABEL_KEYS: Readonly<Record<CalendarView, string>> = {
  day: "calendar.views.day",
  week: "calendar.views.week",
  month: "calendar.views.month",
};
