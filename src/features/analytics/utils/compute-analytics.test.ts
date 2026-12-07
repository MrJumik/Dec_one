import { describe, expect, it } from "vitest";

import type {
  AnalyticsDataset,
  AnalyticsEvent,
  AnalyticsEventType,
  AnalyticsQuery,
} from "@/features/analytics/types/analytics.types";
import {
  computeAnalyticsMetric,
  computeAnalyticsReport,
} from "@/features/analytics/utils/compute-analytics";

function event(
  entityId: string,
  eventType: AnalyticsEventType,
  occurredAt: string,
  overrides: Partial<AnalyticsEvent> = {}
): AnalyticsEvent {
  return {
    id: `${entityId}-${eventType}-${occurredAt}`,
    entityKind: entityId.startsWith("p-") ? "position" : "candidate",
    entityId,
    occurredAt,
    recordedAt: occurredAt,
    eventType,
    actorUserId: "recruiter-1",
    actorName: "Ірина",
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
    dedupeKey: `${entityId}-${eventType}-${occurredAt}`,
    metadata: {},
    ...overrides,
  };
}

const query: AnalyticsQuery = {
  from: "2026-01-01T00:00:00.000Z",
  to: "2026-01-31T23:59:59.999Z",
};

const dataset: AnalyticsDataset = {
  candidates: [
    {
      candidateId: "c-1",
      vacancyId: "p-1",
      departmentId: "eng",
      seniorityId: "middle",
      sourceId: "linkedin",
      ownerUserId: "recruiter-1",
      rejectionReasonId: null,
      firstContactAt: "2026-01-02T10:00:00.000Z",
      offerSentAt: "2026-01-11T10:00:00.000Z",
      offerAcceptedAt: "2026-01-12T10:00:00.000Z",
      hiredAt: "2026-01-12T10:00:00.000Z",
      base: "mass",
      stage: "hired",
      updatedAt: "2026-01-12T10:00:00.000Z",
    },
    {
      candidateId: "c-2",
      vacancyId: "p-2",
      departmentId: "bu",
      seniorityId: "junior",
      sourceId: "work_ua",
      ownerUserId: "recruiter-2",
      rejectionReasonId: "compensation",
      firstContactAt: null,
      offerSentAt: null,
      offerAcceptedAt: null,
      hiredAt: null,
      base: "dec_1",
      stage: "rejected",
      updatedAt: "2026-01-06T10:00:00.000Z",
    },
  ],
  events: [
    event("c-1", "candidate_created", "2026-01-01T09:00:00.000Z", {
      departmentId: "eng",
      sourceId: "linkedin",
      seniorityId: "middle",
      vacancyId: "p-1",
    }),
    event("c-1", "first_contact", "2026-01-02T10:00:00.000Z", {
      departmentId: "eng",
      sourceId: "linkedin",
      seniorityId: "middle",
      vacancyId: "p-1",
    }),
    event("c-1", "stage_changed", "2026-01-03T10:00:00.000Z", {
      fromStage: "created",
      toStage: "interview",
      departmentId: "eng",
      sourceId: "linkedin",
      seniorityId: "middle",
      vacancyId: "p-1",
    }),
    event("c-1", "offer_accepted", "2026-01-12T10:00:00.000Z", {
      departmentId: "eng",
      sourceId: "linkedin",
      seniorityId: "middle",
      vacancyId: "p-1",
      toStage: "hired",
    }),
    event("c-2", "candidate_created", "2026-01-03T09:00:00.000Z", {
      departmentId: "bu",
      sourceId: "work_ua",
      seniorityId: "junior",
      vacancyId: "p-2",
      effectiveUserId: "recruiter-2",
      actorUserId: "recruiter-2",
    }),
    event("c-2", "rejected", "2026-01-06T10:00:00.000Z", {
      departmentId: "bu",
      sourceId: "work_ua",
      seniorityId: "junior",
      vacancyId: "p-2",
      rejectionReasonId: "compensation",
      effectiveUserId: "recruiter-2",
      actorUserId: "recruiter-2",
    }),
    event("p-1", "position_opened", "2026-01-01T10:00:00.000Z", {
      departmentId: "eng",
      vacancyId: "p-1",
      toStage: "active",
    }),
  ],
};

describe("analytics metrics", () => {
  it("counts hires from offer acceptance events", () => {
    const result = computeAnalyticsMetric("hired_candidates", dataset, query);
    expect(result?.value).toBe(1);
    expect(result?.breakdown).toEqual([{ dimension: "recruiter", key: "recruiter-1", value: 1 }]);
  });

  it("computes time to hire from first contact, not from candidate creation", () => {
    const result = computeAnalyticsMetric("time_to_hire", dataset, query);
    expect(result?.unit).toBe("days");
    expect(result?.value).toBe(10);
  });

  it("computes time to fill from vacancy opening to offer acceptance", () => {
    const result = computeAnalyticsMetric("time_to_fill", dataset, query);
    expect(result?.value).toBe(11);
  });

  it("uses all-time openings even when the period starts after the vacancy opened", () => {
    const result = computeAnalyticsMetric("time_to_fill", {
      ...dataset,
      events: dataset.events.filter((item) => item.eventType !== "position_opened"),
      openingEvents: [
        event("p-1", "position_opened", "2025-12-20T10:00:00.000Z", {
          departmentId: "eng",
          vacancyId: "p-1",
        }),
      ],
    }, query);

    expect(result?.value).toBe(23);
  });

  it("attributes a hire to the event owner instead of the acting administrator", () => {
    const hire = event("c-3", "offer_accepted", "2026-01-15T10:00:00.000Z", {
      actorUserId: "admin",
      actorName: "Admin",
      effectiveUserId: "admin",
      toOwnerUserId: "recruiter-2",
      departmentId: "bu",
      vacancyId: "p-2",
      sourceId: "work_ua",
      seniorityId: "junior",
    });
    const result = computeAnalyticsMetric("hired_candidates", {
      ...dataset,
      events: [hire],
    }, query);

    expect(result?.breakdown).toEqual([
      { dimension: "recruiter", key: "recruiter-2", value: 1 },
    ]);
  });

  it("breaks rejections down by reason", () => {
    const result = computeAnalyticsMetric("rejections", dataset, query);
    expect(result?.value).toBe(1);
    expect(result?.breakdown).toEqual([{ dimension: "reason", key: "compensation", value: 1 }]);
  });

  it("computes source conversion with custom sources as regular keys", () => {
    const result = computeAnalyticsMetric("source_conversion", dataset, query);
    expect(result?.unit).toBe("percent");
    expect(result?.value).toBe(50);
    expect(result?.breakdown).toEqual([
      { dimension: "source", key: "linkedin", value: 100 },
      { dimension: "source", key: "work_ua", value: 0 },
    ]);
  });

  it("applies recruiter and period filters to every metric", () => {
    expect(computeAnalyticsMetric("rejections", dataset, { ...query, recruiterId: "recruiter-1" })?.value).toBe(0);
    expect(computeAnalyticsMetric("hired_candidates", dataset, { ...query, recruiterId: "recruiter-2" })?.value).toBe(0);
    expect(
      computeAnalyticsMetric("hired_candidates", dataset, {
        from: "2026-02-01T00:00:00.000Z",
        to: "2026-02-28T23:59:59.999Z",
      })?.value
    ).toBe(0);
  });

  it("returns only requested metrics in a report", () => {
    const report = computeAnalyticsReport(dataset, query, ["hired_candidates", "rejections"]);
    expect(report.map((metric) => metric.metricId)).toEqual(["hired_candidates", "rejections"]);
  });
});
