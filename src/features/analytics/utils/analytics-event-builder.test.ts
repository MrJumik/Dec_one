import { describe, expect, it } from "vitest";

import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { Position } from "@/features/positions/types/position.types";

import {
  buildCandidateChangeEvents,
  buildCandidateCreationEvent,
  buildPositionChangeEvents,
} from "@/features/analytics/utils/analytics-event-builder";
import { stableDedupeKey } from "@/features/analytics/utils/analytics-values";

function candidate(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: "c-1",
    base: "mass",
    fullName: "Олена Коваленко",
    fullNameEn: "Olena Kovalenko",
    fullNameEnSource: "auto",
    initials: "ОК",
    age: 30,
    phone: "+380671234567",
    email: "olena@example.com",
    position: "Recruiter",
    recruiter: "Ірина",
    stage: "created",
    risk: "not_risky",
    riskReason: "",
    riskReasons: [],
    city: "Київ",
    district: "",
    availableFrom: "",
    experience: "",
    keywords: [],
    documents: [],
    timeline: [],
    activityTimeline: [],
    interactions: [],
    automation: DEFAULT_AUTOMATION_STATE,
    createdAt: "2026-01-01T10:00:00.000Z",
    avatarColor: "#000000",
    ...overrides,
  };
}

function position(overrides: Partial<Position> = {}): Position {
  return {
    id: "p-1",
    name: "Recruiter",
    department: "Eng",
    priority: "high",
    status: "draft",
    salaryFrom: 1000,
    salaryTo: 2000,
    currency: "UAH",
    hiringGoal: 1,
    currentHired: 0,
    recruiter: "Ірина",
    hiringManager: "Юлія",
    deadline: "2026-02-01",
    description: "",
    requirements: "",
    ...overrides,
  };
}

describe("candidate analytics event builder", () => {
  const now = "2026-01-10T12:00:00.000Z";

  it("does not emit events for an unchanged candidate", () => {
    const value = candidate();
    expect(buildCandidateChangeEvents(value, value, undefined, now)).toEqual([]);
  });

  it("uses the supplied timestamp for first contact and the mutation time for stage changes", () => {
    const previous = candidate();
    const next = candidate({
      stage: "interview",
      firstContactAt: "2026-01-05T09:00:00.000Z",
    });

    const events = buildCandidateChangeEvents(previous, next, undefined, now);
    const stage = events.find((event) => event.eventType === "stage_changed");
    const contact = events.find((event) => event.eventType === "first_contact");

    expect(stage?.fromStage).toBe("created");
    expect(stage?.toStage).toBe("interview");
    expect(stage?.occurredAt).toBe(now);
    expect(contact?.occurredAt).toBe("2026-01-05T09:00:00.000Z");
  });

  it("stores the rejection reason and the real operator when impersonating", () => {
    const previous = candidate();
    const next = candidate({
      stage: "rejected",
      rejectionReasonId: "compensation",
      rejectionReasonLabel: "Compensation",
    });

    const events = buildCandidateChangeEvents(
      previous,
      next,
      {
        userId: "recruiter-1",
        userName: "Ірина",
        actorId: "admin-1",
        actorName: "Admin",
        impersonationSessionId: "imp-1",
      },
      now
    );
    const rejection = events.find((event) => event.eventType === "rejected");

    expect(rejection?.rejectionReasonId).toBe("compensation");
    expect(rejection?.effectiveUserId).toBe("recruiter-1");
    expect(rejection?.actorUserId).toBe("admin-1");
    expect(rejection?.impersonationSessionId).toBe("imp-1");
  });

  it("emits owner, department and vacancy changes from the transition", () => {
    const previous = candidate({ recruiter: "Ірина", departmentId: "rnd", vacancyId: "p-1" });
    const next = candidate({ recruiter: "Марія", departmentId: "eng", vacancyId: "p-2" });

    const events = buildCandidateChangeEvents(previous, next, undefined, now);

    expect(events.map((event) => event.eventType)).toEqual([
      "owner_changed",
      "department_changed",
      "vacancy_assigned",
    ]);
    expect(events[1].fromDepartmentId).toBe("rnd");
    expect(events[1].toDepartmentId).toBe("eng");
  });

  it("captures point-in-time subject context on every event", () => {
    const value = candidate({
      departmentId: "rnd",
      vacancyId: "p-7",
      seniority: "senior",
      sourceId: "djinni",
      rejectionReasonId: "compensation",
    });
    const [created] = [buildCandidateCreationEvent(value)];
    const [changed] = buildCandidateChangeEvents(
      value,
      { ...value, stage: "interview" },
      undefined,
      now
    );

    expect(created.subject_snapshot).toMatchObject({
      recruiterId: "Ірина",
      recruiterName: "Ірина",
      departmentId: "rnd",
      vacancyId: "p-7",
      base: "mass",
      seniorityId: "senior",
      sourceId: "djinni",
      rejectionReasonId: "compensation",
      stage: "created",
    });
    expect(changed.subject_snapshot?.stage).toBe("interview");
  });

  it("produces stable dedupe keys that include all dimensions", () => {
    const previous = candidate({ base: "mass", departmentId: "eng" });
    const next = previous;
    const first = buildCandidateChangeEvents(previous, next, undefined, now);
    const second = buildCandidateChangeEvents(
      candidate({ base: "mass", departmentId: "eng" }),
      candidate({ base: "mass", departmentId: "eng" }),
      undefined,
      now
    );

    expect(first).toEqual([]);
    expect(second).toEqual([]);

    const creation = buildCandidateCreationEvent(candidate({ departmentId: "eng" }));
    const creationAgain = buildCandidateCreationEvent(candidate({ departmentId: "eng" }));
    expect(creation.dedupeKey).toBe(creationAgain.dedupeKey);
    expect(creation.dedupeKey).toBe(stableDedupeKey(creation));
    expect(creation.dedupeKey).not.toBe(
      buildCandidateCreationEvent(candidate({ departmentId: "rnd" })).dedupeKey
    );
  });
});

describe("position analytics event builder", () => {
  it("emits open, close and fill events only on real transitions", () => {
    const opened = position({
      status: "active",
      createdAt: "2026-01-01T10:00:00.000Z",
      openedAt: "2026-01-02T10:00:00.000Z",
    });
    const filled = { ...opened, currentHired: 1, filledAt: "2026-01-20T10:00:00.000Z" };
    const closed = { ...filled, status: "closed" as const, closedAt: "2026-01-21T10:00:00.000Z" };

    const openEvents = buildPositionChangeEvents(null, opened, undefined, "2026-01-02T10:00:00.000Z");
    const fillEvents = buildPositionChangeEvents(opened, filled, undefined, "2026-01-20T10:00:00.000Z");
    const closeEvents = buildPositionChangeEvents(filled, closed, undefined, "2026-01-21T10:00:00.000Z");

    expect(openEvents.map((event) => event.eventType)).toEqual(["position_created", "position_opened"]);
    expect(fillEvents.map((event) => event.eventType)).toEqual(["position_filled"]);
    expect(closeEvents.map((event) => event.eventType)).toEqual(["position_closed"]);
    expect(buildPositionChangeEvents(closed, closed, undefined, "2026-02-01T00:00:00.000Z")).toEqual([]);
  });
});
