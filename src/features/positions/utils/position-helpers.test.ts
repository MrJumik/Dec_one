import { describe, expect, it } from "vitest";

import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { Position } from "@/features/positions/types/position.types";
import {
  getHiredCountForPosition,
  getPositionProgress,
  withDerivedHiredCount,
} from "./position-helpers";

const position: Position = {
  id: "pos-1",
  name: "SMD Operator",
  department: "Виробництво",
  priority: "medium",
  status: "active",
  salaryFrom: 32000,
  salaryTo: 42000,
  currency: "UAH",
  hiringGoal: 2,
  currentHired: 9,
  recruiter: "Ірина Бондар",
  hiringManager: "Андрій Мельник",
  deadline: "2026-12-31",
  description: "",
  requirements: "",
};

function candidate(stage: Candidate["stage"], name: string): Candidate {
  return { stage, position: name } as Candidate;
}

describe("position hired counts", () => {
  it("counts only hired candidates assigned to the position", () => {
    const candidates = [
      candidate("hired", "SMD Operator"),
      candidate("interview", "SMD Operator"),
      candidate("hired", "Test Engineer"),
    ];

    expect(getHiredCountForPosition(position, candidates)).toBe(1);
  });

  it("derives progress from candidates instead of the stored counter", () => {
    const candidates = [
      candidate("hired", "SMD Operator"),
      candidate("hired", "SMD Operator"),
    ];
    const derived = withDerivedHiredCount(position, candidates);

    expect(derived.currentHired).toBe(2);
    expect(getPositionProgress(derived)).toBe(100);
  });
});
