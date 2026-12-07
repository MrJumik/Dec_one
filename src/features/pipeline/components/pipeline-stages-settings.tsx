"use client";

import { useCallback, useState } from "react";
import { SlidersHorizontalIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { isCandidateBaseFilterId } from "@/features/candidates/constants/candidate-bases";
import { useActiveBase } from "@/features/candidates/hooks/use-active-base";
import { PipelineStageManager } from "@/features/pipeline/components/pipeline-stage-manager";
import { usePipelineStages } from "@/features/pipeline/hooks/use-pipeline-stages";
import type { PipelineStageDefinition } from "@/features/pipeline/types/pipeline-stage.types";

function PipelineStagesSettings() {
  const t = useTranslations("pipeline");
  const tBases = useTranslations("candidateBases");
  const tSettings = useTranslations("settings.sections.pipelineStages");
  const { activeBase, activeBaseId, accessibleBases, setActiveBase } = useActiveBase();

  const { stages, save } = usePipelineStages(activeBaseId);
  const [managerOpen, setManagerOpen] = useState(false);

  const handleSaveStages = useCallback(
    async (nextStages: readonly PipelineStageDefinition[]) => {
      if (!activeBaseId) return;
      await save.mutateAsync({ baseId: activeBaseId, stages: nextStages });
    },
    [activeBaseId, save]
  );

  if (accessibleBases.length === 0) {
    return <p className="text-sm text-muted-foreground">{tSettings("empty")}</p>;
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/40 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">{tSettings("hint")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={activeBase ?? "all"}
          onValueChange={(value) => {
            if (
              isCandidateBaseFilterId(value) &&
              (value === "all" || accessibleBases.some((base) => base.id === value))
            ) {
              setActiveBase(value);
            }
          }}
        >
          <SelectTrigger
            aria-label={t("base")}
            className="h-8 w-[190px] rounded-lg border-border bg-card/60 text-xs"
          >
            <SelectValue>
              {!activeBase || activeBase === "all"
                ? tBases("all")
                : tBases(`names.${activeBase}` as never)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{tBases("all")}</SelectItem>
            {accessibleBases.map((base) => {
              const key = `names.${base.id}`;
              return (
                <SelectItem key={base.id} value={base.id}>
                  {tBases.has(key as never) ? tBases(key as never) : base.id}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-lg"
          disabled={!activeBaseId}
          onClick={() => setManagerOpen(true)}
        >
          <SlidersHorizontalIcon aria-hidden />
          {t("stageManager.manage")}
        </Button>
      </div>

      {activeBaseId ? (
        <PipelineStageManager
          open={managerOpen}
          onOpenChange={setManagerOpen}
          baseId={activeBaseId}
          stages={stages}
          onSave={handleSaveStages}
          isSaving={save.isPending}
        />
      ) : null}
    </div>
  );
}

export { PipelineStagesSettings };
