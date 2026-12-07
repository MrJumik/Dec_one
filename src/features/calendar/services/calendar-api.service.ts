"use client";

import type {
  AvailabilityReport,
  CalendarQuery,
  CommonSlotResult,
  GoogleCalendarConnection,
  Meeting,
  MeetingParticipant,
} from "@/features/calendar/types/calendar.types";
import type {
  CreateMeetingRequest,
  UpdateMeetingRequest,
} from "@/features/calendar/utils/meeting-validation";

export interface CalendarMeetingsPayload {
  meetings: Meeting[];
  participantsByMeeting: Record<string, MeetingParticipant[]>;
  total: number;
}

export interface CalendarUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as {
    data?: T;
    code?: string;
    message?: string;
  } | null;

  if (!response.ok) {
    throw new Error(payload?.message ?? `Calendar request failed (${response.status}).`);
  }
  return payload?.data as T;
}

export async function fetchCalendarMeetings(filter: CalendarQuery): Promise<CalendarMeetingsPayload> {
  const params = new URLSearchParams({
    from: filter.from,
    to: filter.to,
  });
  if (filter.recruiterId) params.set("recruiterId", filter.recruiterId);
  if (filter.employeeId) params.set("employeeId", filter.employeeId);
  if (filter.candidateId) params.set("candidateId", filter.candidateId);
  if (filter.vacancyId) params.set("vacancyId", filter.vacancyId);
  if (filter.meetingType) params.set("meetingType", filter.meetingType);
  if (filter.status) params.set("status", filter.status);

  return parseResponse<CalendarMeetingsPayload>(
    await fetch(`/api/calendar/meetings?${params.toString()}`)
  );
}

export async function fetchCalendarUsers(): Promise<CalendarUser[]> {
  return parseResponse<CalendarUser[]>(await fetch("/api/calendar/users"));
}

export interface CalendarMeetingMutationPayload {
  meeting: Meeting;
  participants: MeetingParticipant[];
}

async function mutateJson<T>(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<T> {
  return parseResponse<T>(
    await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  );
}

export function createCalendarMeeting(
  payload: CreateMeetingRequest
): Promise<CalendarMeetingMutationPayload> {
  return mutateJson<CalendarMeetingMutationPayload>("/api/calendar/meetings", "POST", payload);
}

export function updateCalendarMeeting(
  id: string,
  payload: UpdateMeetingRequest
): Promise<CalendarMeetingMutationPayload> {
  return mutateJson<CalendarMeetingMutationPayload>(
    `/api/calendar/meetings/${encodeURIComponent(id)}`,
    "PATCH",
    payload
  );
}

export function cancelCalendarMeeting(id: string): Promise<Meeting> {
  return mutateJson<Meeting>(`/api/calendar/meetings/${encodeURIComponent(id)}`, "DELETE");
}

export interface CalendarExternalPersonOption {
  id: string;
  displayName: string;
  email: string;
}

export interface CalendarConnectionsPayload {
  connections: GoogleCalendarConnection[];
  canManageAll: boolean;
  externalPeople: CalendarExternalPersonOption[];
}

export async function fetchCalendarConnections(): Promise<CalendarConnectionsPayload> {
  return parseResponse<CalendarConnectionsPayload>(
    await fetch("/api/calendar/connections", { cache: "no-store" })
  );
}

export interface GoogleConnectionStart {
  url: string;
  state: string;
}

export async function startCalendarGoogleConnection(
  ownerKind: "internal" | "external",
  externalPersonId?: string
): Promise<GoogleConnectionStart> {
  const params = new URLSearchParams({ ownerKind });
  if (externalPersonId) params.set("externalPersonId", externalPersonId);
  return parseResponse<GoogleConnectionStart>(
    await fetch(`/api/calendar/connections/authorize?${params.toString()}`)
  );
}

export function disconnectCalendarGoogleConnection(id: string): Promise<{ id: string }> {
  return mutateJson<{ id: string }>(
    `/api/calendar/connections/${encodeURIComponent(id)}`,
    "DELETE"
  );
}

export interface AvailabilityCheckRequest {
  meetingId: string;
  from: string;
  to: string;
  durationMinutes: number;
}

export interface AvailabilityCheckResponse {
  reports: AvailabilityReport[];
  commonSlots: CommonSlotResult;
}

export function checkCalendarAvailability(
  payload: AvailabilityCheckRequest
): Promise<AvailabilityCheckResponse> {
  return mutateJson<AvailabilityCheckResponse>("/api/calendar/availability", "POST", payload);
}
