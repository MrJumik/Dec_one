"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePermission } from "@/features/auth/context/permission-context";
import { isCandidateBaseFilterId } from "@/features/candidates/constants/candidate-bases";
import { useActiveBase } from "@/features/candidates/hooks/use-active-base";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { PipelineBoard } from "@/features/pipeline/components/pipeline-board";
import { PipelineFilters } from "@/features/pipeline/components/pipeline-filters";
import { PipelineListView } from "@/features/pipeline/components/pipeline-list-view";
import { PipelineStageManager } from "@/features/pipeline/components/pipeline-stage-manager";
import { usePipelineStages } from "@/features/pipeline/hooks/use-pipeline-stages";
import {
  PipelinePreview,
  PipelinePreviewContent,
} from "@/features/pipeline/components/pipeline-preview";
import { PipelineStatsBar } from "@/features/pipeline/components/pipeline-stats-bar";
import type { PipelineStageDefinition } from "@/features/pipeline/types/pipeline-stage.types";
import { ViewSwitcher } from "@/features/pipeline/components/view-switcher";
import {
  DEFAULT_PIPELINE_FILTERS,
  type PipelineFiltersState,
  type PipelineView,
} from "@/features/pipeline/types/pipeline.types";
import {
  computePipelineStats,
  filterPipelineCandidates,
} from "@/features/pipeline/utils/pipeline-helpers";
import { useMediaQuery } from "@/hooks/use-media-query";
import { fadeIn } from "@/lib/motion/presets";

function PipelinePage() {
  const t = useTranslations("pipeline");
  const tBases = useTranslations("candidateBases");
  const tStageManager = useTranslations("pipeline.stageManager");
  const prefersReducedMotion = useReducedMotion();
  const isWide = useMediaQuery("(min-width: 1280px)");
  const canManageStages = usePermission("manage_pipeline_stages");
  const { activeBase, activeBaseId, accessibleBases, setActiveBase } = useActiveBase();

  const [view, setView] = useState<PipelineView>("board");
  const [filters, setFilters] = useState<PipelineFiltersState>(DEFAULT_PIPELINE_FILTERS);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [stageManagerOpen, setStageManagerOpen] = useState(false);

  const accessibleBaseIds = useMemo(
    () => accessibleBases.map((base) => base.id),
    [accessibleBases]
  );
  const candidateQueryOptions = useMemo(
    () => ({
      search: filters.search,
      baseId: activeBase === "all" ? undefined : (activeBaseId ?? undefined),
      allowedBaseIds: accessibleBaseIds,
    }),
    [accessibleBaseIds, activeBase, activeBaseId, filters.search]
  );
  const { candidates } = useCandidatesList(candidateQueryOptions);
  const { stages, activeStages, save } = usePipelineStages(activeBaseId);

  const handleSaveStages = useCallback(
    async (nextStages: readonly PipelineStageDefinition[]) => {
      if (!activeBaseId) return;
      await save.mutateAsync({ baseId: activeBaseId, stages: nextStages });
    },
    [activeBaseId, save]
  );

  const filteredCandidates = useMemo(
    () => filterPipelineCandidates(candidates, filters),
    [candidates, filters]
  );

  const stats = useMemo(
    () => computePipelineStats(filteredCandidates, activeStages),
    [activeStages, filteredCandidates]
  );

  useEffect(() => {
    if (
      selectedCandidate &&
      !filteredCandidates.some((c) => c.id === selectedCandidate.id)
    ) {
      setSelectedCandidate(null);
      return;
    }

    if (selectedCandidate) {
      const fresh = candidates.find((c) => c.id === selectedCandidate.id);
      if (fresh && (fresh.stage !== selectedCandidate.stage || fresh.poolStatus !== selectedCandidate.poolStatus || fresh.owner?.id !== selectedCandidate.owner?.id)) {
        setSelectedCandidate(fresh);
      }
    }
  }, [candidates, filteredCandidates, selectedCandidate]);

  const handleSelect = useCallback((candidate: Candidate) => {
    setSelectedCandidate(candidate);
  }, []);

  const handleCandidateUpdated = useCallback((candidate: Candidate) => {
    setSelectedCandidate((current) => (current?.id === candidate.id ? candidate : current));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_PIPELINE_FILTERS);
  }, []);

  return (
    <TooltipProvider delay={200}>
      <motion.div
        className="space-y-6"
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        variants={fadeIn}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>
          <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
            <span className="text-xs font-medium text-muted-foreground">{t("base")}</span>
            <Select
              value={activeBase ?? "all"}
              onValueChange={(value) => {
                if (isCandidateBaseFilterId(value) && (value === "all" || accessibleBaseIds.includes(value))) {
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
            {canManageStages && activeBaseId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-lg"
                onClick={() => setStageManagerOpen(true)}
              >
                <SlidersHorizontalIcon aria-hidden />
                {tStageManager("manage")}
              </Button>
            )}
            <ViewSwitcher view={view} onViewChange={setView} />
          </div>
        </div>

        <PipelineStatsBar stats={stats} />

        <PipelineFilters
          filters={filters}
          onChange={setFilters}
          onClear={handleClearFilters}
          stages={activeStages}
        />

        <div className="flex items-start gap-5">
          <div className="min-w-0 flex-1">
            {view === "board" ? (
              <PipelineBoard
                candidates={filteredCandidates}
                stages={stages}
                selectedId={selectedCandidate?.id ?? null}
                onSelect={handleSelect}
                onCandidateUpdated={handleCandidateUpdated}
              />
            ) : (
              <PipelineListView
                candidates={filteredCandidates}
                selectedId={selectedCandidate?.id ?? null}
                onSelect={handleSelect}
              />
            )}
          </div>

          {isWide && (
            <PipelinePreview
              candidate={selectedCandidate}
              onClose={() => setSelectedCandidate(null)}
            />
          )}
        </div>

        {!isWide && (
          <Sheet
            open={Boolean(selectedCandidate)}
            onOpenChange={(open) => {
              if (!open) setSelectedCandidate(null);
            }}
          >
            <SheetContent side="right" className="w-full border-border bg-card sm:max-w-md">
              <SheetHeader className="sr-only">
                <SheetTitle>{t("preview.title")}</SheetTitle>
              </SheetHeader>
              <AnimatePresence mode="wait">
                {selectedCandidate && (
                  <motion.div
                    key={selectedCandidate.id}
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="pt-2"
                  >
                    <PipelinePreviewContent
                      candidate={selectedCandidate}
                      onClose={() => setSelectedCandidate(null)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </SheetContent>
          </Sheet>
        )}

        {canManageStages && activeBaseId && (
          <PipelineStageManager
            open={stageManagerOpen}
            onOpenChange={setStageManagerOpen}
            baseId={activeBaseId}
            stages={stages}
            onSave={handleSaveStages}
            isSaving={save.isPending}
          />
        )}
      </motion.div>
    </TooltipProvider>
  );
}

export { PipelinePage };
