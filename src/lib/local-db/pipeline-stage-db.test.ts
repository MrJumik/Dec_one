import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PipelineStageDefinition } from "@/features/pipeline/types/pipeline-stage.types";

const mocks = vi.hoisted(() => ({
  listLocalEntityRecords: vi.fn(),
  upsertLocalEntities: vi.fn(),
}));

vi.mock("@/lib/local-db/app-state-db", () => ({
  listLocalEntityRecords: mocks.listLocalEntityRecords,
  upsertLocalEntities: mocks.upsertLocalEntities,
}));

import { listPersistedPipelineStages } from "@/lib/local-db/pipeline-stage-db";

function stage(
  id: string,
  baseId: string,
  label: string,
  sortOrder: number
): PipelineStageDefinition {
  return { id, baseId, label, sortOrder, isActive: true };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("listPersistedPipelineStages", () => {
  it("prefers canonical stage rows over legacy namespaced duplicates", async () => {
    mocks.listLocalEntityRecords.mockResolvedValue([
      {
        entityId: "mass_hiring:created",
        value: stage("created", "mass", "Legacy created", 0),
      },
      {
        entityId: "mass_hiring:applied",
        value: stage("applied", "mass", "Legacy applied", 1),
      },
      {
        entityId: "mass:created",
        value: stage("created", "mass", "Створений", 0),
      },
      {
        entityId: "mass:applied",
        value: stage("applied", "mass", "Відібрано", 1),
      },
      {
        entityId: "dec_1:created",
        value: stage("created", "dec_1", "Created", 0),
      },
    ]);

    const result = await listPersistedPipelineStages("mass");

    expect(result.map((entry) => entry.id)).toEqual(["created", "applied"]);
    expect(result.map((entry) => entry.label)).toEqual(["Створений", "Відібрано"]);
  });

  it("keeps a legacy row when the base has no canonical row for that id", async () => {
    mocks.listLocalEntityRecords.mockResolvedValue([
      {
        entityId: "mass_hiring:created",
        value: stage("created", "mass", "Legacy created", 0),
      },
      {
        entityId: "mass:created",
        value: stage("created", "mass", "Створений", 0),
      },
      {
        entityId: "mass_hiring:custom_old",
        value: stage("custom_old", "mass", "Old custom stage", 1),
      },
    ]);

    const result = await listPersistedPipelineStages("mass");

    expect(result.map((entry) => entry.id)).toEqual(["created", "custom_old"]);
    expect(result[1]?.label).toBe("Old custom stage");
  });
});
