import type {
  Meeting,
  MeetingParticipant,
} from "@/features/calendar/types/calendar.types";

export interface CalendarViewProps {
  date: string;
  meetingsByDay: ReadonlyMap<string, Meeting[]>;
  participantsByMeeting: Readonly<Record<string, MeetingParticipant[]>>;
}
