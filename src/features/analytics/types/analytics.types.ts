export type AnalyticsEntityKind = "candidate" | "position";

export type AnalyticsEventType =
  | "candidate_created"
  | "first_contact"
  | "stage_changed"
  | "owner_changed"
  | "department_changed"
  | "vacancy_assigned"
  | "base_changed"
  | "seniority_changed"
  | "source_changed"
  | "rejected"
  | "offer_sent"
  | "offer_accepted"
  | "candidate_hired"
  | "archived"
  | "restored"
  | "position_created"
  | "position_opened"
  | "position_closed"
  | "position_filled";

export type AnalyticsDimensionKind =
  | "seniority"
  | "source"
  | "rejection_reason"
  | "department";

export type AnalyticsMetadataValue =
  | string
  | number
  | boolean
  | null
  | readonly (string | number | boolean | null)[];

export type AnalyticsMetadata = Record<string, AnalyticsMetadataValue>;

/**
 * `userId` is the effective user the action was performed for. `actorId` is the
 * real operator when an impersonation session is active.
 */
export interface AnalyticsActor {
  userId: string;
  userName: string;
  actorId?: string;
  actorName?: string;
  impersonationSessionId?: string;
}

/**
 * Point-in-time dimensions copied onto an event at write time. Reports must
 * prefer these values over the candidate/vacancy snapshots, which change later.
 */
export interface AnalyticsSubjectSnapshot {
  recruiterId: string | null;
  recruiterName: string | null;
  departmentId: string | null;
  vacancyId: string | null;
  base: string | null;
  seniorityId: string | null;
  sourceId: string | null;
  rejectionReasonId: string | null;
  stage: string | null;
}

export interface AnalyticsEvent {
  id: string;
  entityKind: AnalyticsEntityKind;
  entityId: string;
  occurredAt: string;
  recordedAt: string;
  eventType: AnalyticsEventType;
  actorUserId: string | null;
  actorName: string | null;
  effectiveUserId: string | null;
  impersonationSessionId: string | null;
  fromStage: string | null;
  toStage: string | null;
  fromOwnerUserId: string | null;
  toOwnerUserId: string | null;
  fromBase: string | null;
  toBase: string | null;
  fromDepartmentId: string | null;
  toDepartmentId: string | null;
  vacancyId: string | null;
  departmentId: string | null;
  seniorityId: string | null;
  sourceId: string | null;
  rejectionReasonId: string | null;
  reason: string | null;
  dedupeKey: string;
  metadata: AnalyticsMetadata;
  subject_snapshot?: AnalyticsSubjectSnapshot | null;
}

export type NewAnalyticsEvent = Omit<AnalyticsEvent, "id" | "recordedAt" | "dedupeKey"> & {
  id?: string;
  recordedAt?: string;
  dedupeKey?: string;
};

export interface CandidateAnalyticsSnapshot {
  candidateId: string;
  vacancyId: string | null;
  departmentId: string | null;
  seniorityId: string | null;
  sourceId: string | null;
  ownerUserId: string | null;
  rejectionReasonId: string | null;
  firstContactAt: string | null;
  offerSentAt: string | null;
  offerAcceptedAt: string | null;
  hiredAt: string | null;
  base: string;
  stage: string;
  updatedAt: string;
}

export interface PositionAnalyticsSnapshot {
  positionId: string;
  openedAt: string | null;
  closedAt: string | null;
  filledAt: string | null;
  departmentId: string | null;
  ownerUserId: string | null;
  hiringManagerUserId: string | null;
  status: string;
  updatedAt: string;
}

export interface AnalyticsPeriod {
  from: string;
  to: string;
}

export interface AnalyticsQuery extends AnalyticsPeriod {
  recruiterId?: string;
  departmentId?: string;
  vacancyId?: string;
  sourceId?: string;
  seniorityId?: string;
  base?: string;
}

export interface AnalyticsDataset {
  candidates: readonly CandidateAnalyticsSnapshot[];
  events: readonly AnalyticsEvent[];
  /** All-time openings, used by Time to Fill even when the report period starts later. */
  openingEvents?: readonly AnalyticsEvent[];
}

/** Server-enforced read restrictions applied before any metric is computed. */
export interface AnalyticsReadScope {
  /** `null`/`undefined` means unrestricted. */
  accessibleBaseIds?: readonly string[] | null;
  canViewRecruiterAnalytics?: boolean;
  canViewDepartmentAnalytics?: boolean;
  principalUserId?: string;
  /** Canonical ID aliases used to normalize legacy display-name owner values. */
  aliases?: ReadonlyMap<string, string>;
  /** Human-readable labels for canonical user IDs. */
  userLabels?: ReadonlyMap<string, string>;
}

export type AnalyticsMetricGroup =
  | "recruiters"
  | "departments"
  | "speed"
  | "seniority"
  | "sources"
  | "rejections";

export type AnalyticsValueType = "count" | "percent" | "days";

export type AnalyticsDimension =
  | "recruiter"
  | "department"
  | "vacancy"
  | "source"
  | "seniority"
  | "base"
  | "stage"
  | "reason";

export interface AnalyticsMetricResult {
  metricId: string;
  value: number;
  unit: AnalyticsValueType;
  breakdown: Array<{
    dimension: AnalyticsDimension;
    key: string;
    value: number;
  }>;
}

/** Precomputed lookups shared by all metrics in a single report run. */
export interface AnalyticsMetricContext {
  dataset: AnalyticsDataset;
  query: AnalyticsQuery;
  /** Events already filtered by period and report filters. */
  events: readonly AnalyticsEvent[];
  snapshots: ReadonlyMap<string, CandidateAnalyticsSnapshot>;
  eventsByCandidate: ReadonlyMap<string, readonly AnalyticsEvent[]>;
  /** Earliest `first_contact` timestamp per candidate. */
  firstContactByCandidate: ReadonlyMap<string, string>;
  /** Earliest all-time `position_opened` timestamp per vacancy. */
  openings: ReadonlyMap<string, string>;
}

export interface AnalyticsMetricDefinition {
  id: string;
  labelKey: string;
  group: AnalyticsMetricGroup;
  valueType: AnalyticsValueType;
  dimensions: readonly AnalyticsDimension[];
  requiredEventTypes: readonly AnalyticsEventType[];
  calculate: (context: AnalyticsMetricContext) => AnalyticsMetricResult;
}

export type AnalyticsTemplatePermission = "view" | "edit";

export interface AnalyticsReportTemplateGrant {
  id: string;
  templateId: string;
  userId: string | null;
  roleId: string | null;
  permission: AnalyticsTemplatePermission;
  createdAt: string;
  updatedAt: string;
}
