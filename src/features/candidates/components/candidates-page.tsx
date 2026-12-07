"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CandidateDrawer } from "@/features/candidates/components/candidate-drawer";
import { CvReaderDialog } from "@/features/candidates/components/cv-reader-dialog";
import { CandidatesLoadError } from "@/features/candidates/components/candidates-load-error";
import { CandidatesTableSkeleton } from "@/features/candidates/components/candidates-table-skeleton";
import { DuplicateCandidateDialog } from "@/features/referrals/components/duplicate-candidate-dialog";
import { CandidateFilters } from "@/features/candidates/components/candidate-filters";
import {
  CandidateQuickPreview,
  PreviewContent,
} from "@/features/candidates/components/candidate-quick-preview";
import { CandidateTable } from "@/features/candidates/components/candidate-table";
import { CandidatesHeader } from "@/features/candidates/components/candidates-header";
import { usePermission } from "@/features/auth/context/permission-context";
import { useSession } from "@/features/auth/context/session-context";
import { useAccessibleBaseIds } from "@/features/candidates/hooks/use-candidate-bases";
import { useActiveBase } from "@/features/candidates/hooks/use-active-base";
import { useCandidateTableColumns } from "@/features/candidates/hooks/use-candidate-table-columns";
import { useSelectableVacancies } from "@/features/candidates/hooks/use-selectable-vacancies";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import { useCandidatesUiStore } from "@/features/candidates/stores/candidates-ui.store";
import { duplicateLookupService } from "@/features/candidates/services/duplicate-lookup.service";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import { createCandidateFromFormValues } from "@/features/candidates/utils/candidate-helpers";
import { filterCandidates } from "@/features/candidates/utils/filter-candidates";
import type { CandidateFieldFormValues } from "@/features/candidate-fields/types/candidate-fields.types";
import { useCandidateFieldRules } from "@/features/candidate-fields/hooks/use-candidate-fields";
import { resolveVacancyBase } from "@/features/positions/utils/vacancy-base";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import type { DuplicateMatch } from "@/lib/duplicate-detection/types";
import { useMediaQuery } from "@/hooks/use-media-query";
import { fadeIn } from "@/lib/motion/presets";

const PAGE_SIZE = 15;

function CandidatesPage() {
  const t = useTranslations("candidates");
  const prefersReducedMotion = useReducedMotion();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const canEditCandidates = usePermission("edit_candidates");
  const { session } = useSession();

  const filters = useCandidatesUiStore((s) => s.filters);
  const accessibleBaseIds = useAccessibleBaseIds();
  const { activeBase, activeBaseId } = useActiveBase();
  const positions = useSelectableVacancies();
  const vacancyNames = useMemo(
    () => Array.from(new Set(positions.map((position) => position.name))),
    [positions]
  );
  const { columns, visibleColumns, toggleColumn, reorderColumns } = useCandidateTableColumns();
  const hiddenColumns = useMemo(
    () => columns.filter((columnId) => !visibleColumns.includes(columnId)),
    [columns, visibleColumns]
  );
  const { candidates, isLoading, isError, error, refetch } = useCandidatesList({
    search: filters.search,
    baseId: activeBaseId ?? undefined,
    keywords: filters.keywords,
    allowedBaseIds: accessibleBaseIds,
  });
  const setFilters = useCandidatesUiStore((s) => s.setFilters);
  const resetFilters = useCandidatesUiStore((s) => s.resetFilters);
  const selectedCandidateId = useCandidatesUiStore((s) => s.selectedCandidateId);
  const setSelectedCandidateId = useCandidatesUiStore((s) => s.setSelectedCandidateId);

  const { createCandidate } = useWorkflowActions();
  const rules = useCandidateFieldRules();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cvReaderOpen, setCvReaderOpen] = useState(false);
  const [columnEditMode, setColumnEditMode] = useState(false);
  const [page, setPage] = useState(1);
  const [duplicateMatch, setDuplicateMatch] = useState<DuplicateMatch | null>(null);
  const [pendingCreate, setPendingCreate] = useState<{
    candidate: Candidate;
    warnings: string[];
  } | null>(null);

  const selectedCandidate = useMemo(
    () => candidates.find((candidate) => candidate.id === selectedCandidateId) ?? null,
    [candidates, selectedCandidateId]
  );

  const filteredCandidates = useMemo(
    () => filterCandidates(candidates, filters),
    [candidates, filters]
  );

  const canViewDuplicateDetails = useMemo(() => {
    if (!duplicateMatch) return false;
    if (duplicateMatch.candidate.restricted) return false;
    return canAccessBase(duplicateMatch.candidate.base, accessibleBaseIds);
  }, [accessibleBaseIds, duplicateMatch]);

  useEffect(() => {
    setPage(1);
  }, [activeBase, filters]);

  useEffect(() => {
    if (selectedCandidateId && !filteredCandidates.some((c) => c.id === selectedCandidateId)) {
      setSelectedCandidateId(null);
    }
  }, [filteredCandidates, selectedCandidateId, setSelectedCandidateId]);

  const handleSelect = useCallback(
    (candidate: Candidate) => {
      setSelectedCandidateId(candidate.id);
    },
    [setSelectedCandidateId]
  );

  const handleClearFilters = useCallback(() => {
    resetFilters();
  }, [resetFilters]);

  const finishCreate = useCallback(
    async (
      candidate: Candidate,
      warnings: string[],
      options?: { allowDuplicate?: boolean; createdFrom?: string }
    ) => {
      try {
        const result = await createCandidate(candidate, options);

        if (!result.success) {
          setDuplicateMatch(result.duplicate);
          setPendingCreate({ candidate, warnings });
          return;
        }

        setSelectedCandidateId(result.candidate.id);
        setPage(1);
        setDrawerOpen(false);
        setDuplicateMatch(null);
        setPendingCreate(null);
        toast.success(t("toast.added", { name: result.candidate.fullName }));
        warnings.forEach((warning) => toast.warning(warning));
        refetch();
      } catch (error) {
        console.error("[Repository] finishCreate error:", error);
        const message = error instanceof Error ? error.message : String(error);
        toast.error(t("toast.createFailed"), { description: message });
        throw error;
      }
    },
    [createCandidate, refetch, setSelectedCandidateId, t]
  );

  const handleCreateCandidate = useCallback(
    async (
      values: CandidateFieldFormValues,
      resume?: Candidate["documents"][number],
      options?: { allowDuplicate?: boolean; createdFrom?: string }
    ) => {
      const vacancyId = String(values.position ?? "");
      const vacancy = positions.find(
        (position) => position.id === vacancyId || position.name === vacancyId
      );
      if (!vacancy) {
        toast.error(t("createForm.vacancyRequired"));
        throw new Error(t("createForm.vacancyRequired"));
      }

      const vacancyBase = resolveVacancyBase(vacancy, accessibleBaseIds, activeBase);
      if (!vacancyBase.ok) {
        const message = t("createForm.vacancyBaseUnavailable");
        toast.error(message);
        throw new Error(message);
      }

      const { candidate: newCandidate, warnings } = createCandidateFromFormValues(values, rules, {
        resume,
        base: vacancyBase.baseId,
        position: vacancy.name,
        vacancyId: vacancy.id,
        createdFrom: options?.createdFrom ?? "manual",
        actor: session?.user
          ? {
              userId: session.user.id,
              userName: session.user.fullName,
              userInitials: session.user.initials,
              userAvatarColor: session.user.avatarColor ?? "bg-muted",
            }
          : undefined,
      });

      if (!options?.allowDuplicate) {
        const duplicate = await duplicateLookupService.findAcrossAllBases({
          phone: newCandidate.phone,
          email: newCandidate.email,
          fullName: newCandidate.fullName,
          position: newCandidate.position,
        });
        if (duplicate) {
          setDuplicateMatch(duplicate);
          setPendingCreate({ candidate: newCandidate, warnings });
          return;
        }
      }

      await finishCreate(newCandidate, warnings, options);
    },
    [accessibleBaseIds, activeBase, finishCreate, positions, rules, session?.user, t]
  );

  const handleCreateAnyway = useCallback(async () => {
    if (!pendingCreate) {
      return;
    }

    const duplicateId = duplicateMatch?.candidateId;
    await finishCreate(
      {
        ...pendingCreate.candidate,
        duplicateOfCandidateId: duplicateId,
      },
      pendingCreate.warnings,
      { allowDuplicate: true }
    );
  }, [duplicateMatch?.candidateId, finishCreate, pendingCreate]);

  return (
    <TooltipProvider delay={200}>
      <motion.div
        className="space-y-6"
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        variants={fadeIn}
      >
        <CandidatesHeader
          onAddCandidate={() => setDrawerOpen(true)}
          onReadCv={() => setCvReaderOpen(true)}
        />

        <CandidateFilters
          filters={filters}
          vacancyNames={vacancyNames}
          onChange={setFilters}
          onClear={handleClearFilters}
        />

        {isLoading ? (
          <CandidatesTableSkeleton columnCount={visibleColumns.length} className="min-w-0 flex-1" />
        ) : isError ? (
          <CandidatesLoadError
            message={error?.message}
            onRetry={refetch}
            className="min-w-0 flex-1"
          />
        ) : (
          <div className="flex items-start gap-5">
            <CandidateTable
              className="min-w-0 flex-1"
              candidates={filteredCandidates}
              selectedId={selectedCandidate?.id ?? null}
              onSelect={handleSelect}
              onClearFilters={handleClearFilters}
              onAddCandidate={canEditCandidates ? () => setDrawerOpen(true) : undefined}
              visibleColumns={visibleColumns}
              columnEditMode={columnEditMode}
              hiddenColumns={hiddenColumns}
              onToggleColumnEditMode={() => setColumnEditMode((value) => !value)}
              onReorderColumns={reorderColumns}
              onToggleColumnVisibility={toggleColumn}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />

            <CandidateQuickPreview
              candidate={selectedCandidate}
              onClose={() => setSelectedCandidateId(null)}
            />
          </div>
        )}

        {!isDesktop && (
          <Sheet
            open={Boolean(selectedCandidate)}
            onOpenChange={(open) => {
              if (!open) setSelectedCandidateId(null);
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
                    <PreviewContent
                      candidate={selectedCandidate}
                      onClose={() => setSelectedCandidateId(null)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </SheetContent>
          </Sheet>
        )}

        <CandidateDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          onSubmit={handleCreateCandidate}
        />

        <CvReaderDialog
          open={cvReaderOpen}
          onOpenChange={setCvReaderOpen}
          onSubmit={async (values, resume, options) => {
            setCvReaderOpen(false);
            await handleCreateCandidate(values, resume, options);
          }}
        />

        <DuplicateCandidateDialog
          open={Boolean(duplicateMatch)}
          onOpenChange={(open) => {
            if (!open) {
              setDuplicateMatch(null);
              setPendingCreate(null);
            }
          }}
          match={duplicateMatch}
          canViewDetails={canViewDuplicateDetails}
          onCreateAnyway={() => {
            void handleCreateAnyway();
          }}
        />
      </motion.div>
    </TooltipProvider>
  );
}

export { CandidatesPage };
