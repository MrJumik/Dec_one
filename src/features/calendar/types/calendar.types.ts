export type MeetingType = "initial" | "technical" | "final" | "other";
export type MeetingStatus = "planned" | "confirmed" | "completed" | "cancelled";
export type ParticipantKind = "internal" | "external";
export type ParticipantRole =
  | "organizer"
  | "recruiter"
  | "interviewer"
  | "observer"
  | "external";
export type ParticipantResponseStatus =
  | "unknown"
  | "needs_action"
  | "accepted"
  | "declined"
  | "tentative";
/**
 * `unverified` is never equivalent to `available`: absence of free/busy data
 * must not be presented as confirmation that a person is free.
 */
export type AvailabilityStatus = "unverified" | "available" | "busy" | "access_denied";
export type ExternalCalendarAccessStatus =
  | "unverified"
  | "available"
  | "denied"
  | "revoked";
export type GoogleConnectionOwnerKind = "internal" | "external";
export type GoogleConnectionStatus = "active" | "expired" | "revoked" | "disconnected";
export type CalendarHistoryAction =
  | "created"
  | "rescheduled"
  | "confirmed"
  | "cancelled"
  | "completed"
  | "participants_changed"
  | "sync_created"
  | "sync_updated"
  | "sync_cancelled"
  | "sync_failed"
  | "availability_checked";
export type CalendarSyncOperationType = "create" | "update" | "cancel";
export type CalendarSyncStatus = "pending" | "synced" | "failed" | "skipped";

export interface CalendarActor {
  userId: string;
  userName: string;
  actorId?: string;
  actorName?: string;
}

export interface TimeInterval {
  start: string;
  end: string;
}

export interface Meeting {
  id: string;
  candidateId: string | null;
  vacancyId: string | null;
  vacancyTitle: string | null;
  organizerUserId: string;
  meetingType: MeetingType;
  status: MeetingStatus;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  timezone: string;
  description: string | null;
  googleEventId: string | null;
  googleMeetUrl: string | null;
  createdByUserId: string | null;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  dedupeKey: string;
}

export interface MeetingParticipant {
  id: string;
  meetingId: string;
  participantKind: ParticipantKind;
  internalUserId: string | null;
  externalPersonId: string | null;
  email: string;
  displayName: string;
  role: ParticipantRole;
  responseStatus: ParticipantResponseStatus;
  availabilityStatus: AvailabilityStatus;
  availabilityCheckedAt: string | null;
  /** Updates replace participants by deactivating old rows, never deleting them. */
  isActive: boolean;
  createdAt: string;
  dedupeKey: string;
}

export interface ExternalPerson {
  id: string;
  displayName: string;
  email: string;
  emailKey: string;
  notes: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExternalCalendar {
  id: string;
  externalPersonId: string;
  googleAccountEmail: string;
  calendarId: string;
  accessStatus: ExternalCalendarAccessStatus;
  lastCheckedAt: string | null;
  connectionId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Token ciphertext is deliberately absent: it never leaves the server layer. */
export interface GoogleCalendarConnection {
  id: string;
  ownerKind: GoogleConnectionOwnerKind;
  ownerUserId: string | null;
  externalPersonId: string | null;
  googleAccountEmail: string;
  calendarId: string;
  scopes: string;
  tokenExpiresAt: string | null;
  status: GoogleConnectionStatus;
  lastError: string | null;
  connectedAt: string;
  updatedAt: string;
  dedupeKey: string;
}

export interface MeetingHistoryEntry {
  id: string;
  meetingId: string;
  action: CalendarHistoryAction;
  actorUserId: string | null;
  actorName: string | null;
  fromValues: Record<string, unknown>;
  toValues: Record<string, unknown>;
  error: Record<string, unknown> | null;
  occurredAt: string;
  dedupeKey: string;
}

export interface CalendarSyncOperation {
  id: string;
  meetingId: string;
  operationType: CalendarSyncOperationType;
  idempotencyKey: string;
  providerEventId: string | null;
  status: CalendarSyncStatus;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarQuery {
  from: string;
  to: string;
  recruiterId?: string;
  employeeId?: string;
  candidateId?: string;
  vacancyId?: string;
  meetingType?: MeetingType;
  status?: MeetingStatus;
}

export interface ParticipantInput {
  participantKind: ParticipantKind;
  internalUserId?: string;
  externalPersonId?: string;
  email: string;
  displayName: string;
  role: ParticipantRole;
}

export interface CreateMeetingInput {
  candidateId?: string;
  vacancyId?: string;
  vacancyTitle?: string;
  organizerUserId: string;
  meetingType: MeetingType;
  startsAt: string;
  durationMinutes: number;
  timezone: string;
  description?: string;
  participants: readonly ParticipantInput[];
  dedupeKey?: string;
}

export interface AvailabilityReport {
  participantId: string;
  status: AvailabilityStatus;
  busy: readonly TimeInterval[];
  message?: string;
}

export interface CommonSlotResult {
  slots: readonly TimeInterval[];
  warnings: readonly { participantId: string; status: AvailabilityStatus }[];
}
