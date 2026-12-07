import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  AnalyticsEvent,
  AnalyticsEventType,
  CandidateAnalyticsSnapshot,
} from "@/features/analytics/types/analytics.types";
import {
  getAnalyticsReport,
  normalizeAnalyticsQuery,
} from "@/features/analytics/services/analytics-report.service";

const mocks = vi.hoisted(() => ({
  listAnalyticsEvents: vi.fn(),
  listCandidateAnalytics: vi.fn(),
  listAnalyticsDimensions: vi.fn(),
}));

vi.mock("@/features/analytics/services/analytics-event-db", () => ({
  listAnalyticsEvents: mocks.listAnalyticsEvents,
  listCandidateAnalytics: mocks.listCandidateAnalytics,
  listAnalyticsDimensions: mocks.listAnalyticsDimensions,
}));

function event(
  entityId: string,
  eventType: AnalyticsEventType,
  occurredAt: string,
  overrides: Partial<AnalyticsEvent> = {}
): AnalyticsEvent {
  return {
    id: `${entityId}:${eventType}`,
    entityKind: "candidate",
    entityId,
    occurredAt,
    recordedAt: occurredAt,
    eventType,
    actorUserId: "recruiter-1",
    actorName: "Recruiter One",
    effectiveUserId: "recruiter-1",
    impersonationSessionId: null,
    fromStage: null,
    toStage: null,
    fromOwnerUserId: null,
    toOwnerUserId: null,
    fromBase: null,
    toBase: null,
    fromDepartmentId: null,
    toDepartmentId: null,
    vacancyId: null,
    departmentId: null,
    seniorityId: null,
    sourceId: null,
    rejectionReasonId: null,
    reason: null,
    dedupeKey: `${entityId}:${eventType}`,
    metadata: {},
    ...overrides,
  };
}

const candidates: CandidateAnalyticsSnapshot[] = [
  {
    candidateId: "c-1",
    vacancyId: "p-1",
    departmentId: "eng",
    seniorityId: "middle",
    sourceId: "linkedin",
    ownerUserId: "recruiter-1",
    rejectionReasonId: null,
    firstContactAt: "2026-01-02T10:00:00.000Z",
    offerSentAt: null,
    offerAcceptedAt: "2026-01-10T10:00:00.000Z",
    hiredAt: "2026-01-10T10:00:00.000Z",
    base: "mass",
    stage: "hired",
    updatedAt: "2026-01-10T10:00:00.000Z",
  },
  {
    candidateId: "c-2",
    vacancyId: "p-2",
    departmentId: "bu",
    seniorityId: "junior",
    sourceId: "work_ua",
    ownerUserId: "recruiter-2",
    rejectionReasonId: null,
    firstContactAt: null,
    offerSentAt: null,
    offerAcceptedAt: "2026-01-11T10:00:00.000Z",
    hiredAt: "2026-01-11T10:00:00.000Z",
    base: "dec_1",
    stage: "hired",
    updatedAt: "2026-01-11T10:00:00.000Z",
  },
];

const events: AnalyticsEvent[] = [
  event("c-1", "offer_accepted", "2026-01-10T10:00:00.000Z", {
    departmentId: "eng",
    vacancyId: "p-1",
    subject_snapshot: {
      recruiterId: "recruiter-1",
      recruiterName: "Recruiter One",
      departmentId: "eng",
      vacancyId: "p-1",
      base: "mass",
      seniorityId: "middle",
      sourceId: "linkedin",
      rejectionReasonId: null,
      stage: "hired",
    },
  }),
  event("c-2", "offer_accepted", "2026-01-11T10:00:00.000Z", {
    actorUserId: "recruiter-2",
    effectiveUserId: "recruiter-2",
    departmentId: "bu",
    vacancyId: "p-2",
    subject_snapshot: {
      recruiterId: "recruiter-2",
      recruiterName: "Recruiter Two",
      departmentId: "bu",
      vacancyId: "p-2",
      base: "dec_1",
      seniorityId: "junior",
      sourceId: "work_ua",
      rejectionReasonId: null,
      stage: "hired",
    },
  }),
];

const query = {
  from: "2026-01-01T00:00:00.000Z",
  to: "2026-01-31T23:59:59.999Z",
};

describe("analytics report service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listCandidateAnalytics.mockResolvedValue(candidates);
    mocks.listAnalyticsEvents.mockResolvedValue(events);
    mocks.listAnalyticsDimensions.mockResolvedValue([
      {
        id: "eng",
        labelKey: "analytics.departments.eng",
        isActive: true,
        sortOrder: 30,
      },
    ]);
  });

  it("returns metrics, dimensions and the normalized query", async () => {
    const report = await getAnalyticsReport(query);
    const hired = report.metrics.find((metric) => metric.metricId === "hired_candidates");

    expect(hired?.value).toBe(2);
    expect(report.query).toEqual(query);
    expect(report.dimensions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "department",
          id: "eng",
          labelKey: "analytics.departments.eng",
        }),
        expect.objectContaining({ kind: "recruiter", id: "recruiter-1" }),
      ])
    );
    expect(mocks.listAnalyticsEvents).toHaveBeenCalledWith({
      from: query.from,
      to: query.to,
    });
  });

  it("filters metrics by recruiter using point-in-time snapshots", async () => {
    const report = await getAnalyticsReport({ ...query, recruiterId: "recruiter-2" });
    const hired = report.metrics.find((metric) => metric.metricId === "hired_candidates");

    expect(hired?.value).toBe(1);
    expect(hired?.breakdown).toEqual([
      { dimension: "recruiter", key: "recruiter-2", value: 1 },
    ]);
  });

  it("filters metrics by base from the event subject snapshot", async () => {
    const report = await getAnalyticsReport({ ...query, base: "dec_1" });
    const hired = report.metrics.find((metric) => metric.metricId === "hired_candidates");

    expect(hired?.value).toBe(1);
  });

  it("normalizes display-name recruiter filters through aliases", async () => {
    const report = await getAnalyticsReport(
      { ...query, recruiterId: "Recruiter Two" },
      undefined,
      { aliases: new Map([["Recruiter Two", "recruiter-2"]]) }
    );
    const hired = report.metrics.find((metric) => metric.metricId === "hired_candidates");

    expect(hired?.value).toBe(1);
    expect(report.query.recruiterId).toBe("recruiter-2");
  });

  it("enforces recruiter and department read scope", async () => {
    const report = await getAnalyticsReport(query, undefined, {
      canViewRecruiterAnalytics: false,
      canViewDepartmentAnalytics: false,
      principalUserId: "recruiter-1",
      aliases: new Map([["Recruiter Two", "recruiter-2"]]),
    });
    const hired = report.metrics.find((metric) => metric.metricId === "hired_candidates");
    const departments = report.metrics.find(
      (metric) => metric.metricId === "candidates_by_department"
    );

    expect(hired?.value).toBe(1);
    expect(hired?.breakdown).toEqual([]);
    expect(departments?.breakdown).toEqual([]);
    expect(report.dimensions.some((option) => option.kind === "recruiter")).toBe(false);
    expect(report.dimensions.some((option) => option.kind === "department")).toBe(false);
  });
});

describe("normalizeAnalyticsQuery", () => {
  it("expands date-only boundaries and trims filter values", () => {
    expect(
      normalizeAnalyticsQuery({
        from: "2026-01-01",
        to: "2026-01-31",
        recruiterId: "  recruiter-1  ",
      })
    ).toEqual({
      from: "2026-01-01T00:00:00.000Z",
      to: "2026-01-31T23:59:59.999Z",
      recruiterId: "recruiter-1",
    });
  });

  it("rejects invalid dates and reversed periods", () => {
    expect(normalizeAnalyticsQuery({ from: "not-a-date" })).toBeNull();
    expect(
      normalizeAnalyticsQuery({
        from: "2026-02-02T00:00:00.000Z",
        to: "2026-02-01T00:00:00.000Z",
      })
    ).toBeNull();
  });
});
