"use client";

import type { PipelineStageDefinition } from "@/features/pipeline/types/pipeline-stage.types";

const BASE_PATH = "/api/local/pipeline-stages";

async function readError(response: Response, fallback: string): Promise<Error> {
  try {
    const body = (await response.json()) as { message?: string };
    return new Error(body.message ?? fallback);
  } catch {
    return new Error(fallback);
  }
}

async function parseStages(response: Response, fallback: string): Promise<PipelineStageDefinition[]> {
  if (!response.ok) throw await readError(response, fallback);

  const body = (await response.json()) as { stages?: PipelineStageDefinition[] };
  return body.stages ?? [];
}

export const localPipelineStageApi = {
  async list(baseId: string, includeInactive: boolean): Promise<PipelineStageDefinition[]> {
    const params = new URLSearchParams({ baseId });
    if (includeInactive) params.set("includeInactive", "true");

    return parseStages(
      await fetch(`${BASE_PATH}?${params.toString()}`, { cache: "no-store" }),
      "Could not load pipeline stages."
    );
  },

  async save(
    baseId: string,
    stages: readonly PipelineStageDefinition[],
    seedOnlyIfEmpty = false
  ): Promise<PipelineStageDefinition[]> {
    return parseStages(
      await fetch(BASE_PATH, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseId,
          stages,
          ...(seedOnlyIfEmpty ? { seedOnlyIfEmpty: true } : {}),
        }),
      }),
      "Could not save pipeline stages."
    );
  },
};
