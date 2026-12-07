"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CandidateMeetingsSection } from "@/features/calendar/components/candidate-meetings-section";
import { CandidateAssignmentSection } from "@/features/candidates/components/profile/candidate-assignment-section";
import { CandidateDocumentsSection } from "@/features/candidates/components/profile/candidate-documents-section";
import { CandidateKeywordsSection } from "@/features/candidates/components/profile/candidate-keywords-section";
import { CandidateQuestionnaireSection } from "@/features/candidates/components/profile/candidate-questionnaire-section";
import { CandidateNotesSection } from "@/features/candidates/components/profile/candidate-notes-section";
import { CandidateProfileHeader } from "@/features/candidates/components/profile/candidate-profile-header";
import { CandidateRecommendSection } from "@/features/candidates/components/profile/candidate-recommend-section";
import { CandidateRestrictedProfile } from "@/features/candidates/components/profile/candidate-restricted-profile";
import { CandidateSummarySection } from "@/features/candidates/components/profile/candidate-summary-section";
import { CandidateInteractionSection } from "@/features/candidates/components/profile/candidate-interaction-section";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import { RecruitmentActionsSection } from "@/features/candidates/components/profile/recruitment-actions-section";
import { RecruitmentProgress } from "@/features/candidates/components/profile/recruitment-progress";
import type { CandidateRejectionReasonId } from "@/features/candidates/constants/rejection-reasons";
import { useCandidate } from "@/features/candidates/hooks/use-candidates";
import { useRestrictedCandidate } from "@/features/candidates/hooks/use-restricted-candidate";
import { useDeleteCandidateMutation } from "@/features/candidates/hooks/use-candidate-mutations";
import { recordCandidateInteraction } from "@/features/candidates/services/candidate.service";
import { useCandidateSeenStore } from "@/features/candidates/stores/candidate-seen.store";
import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import { DynamicCandidateProfileSections } from "@/features/candidate-fields/components/dynamic-candidate-profile-sections";
import { useCandidateFieldRules, useVisibleCandidateFields } from "@/features/candidate-fields/hooks/use-candidate-fields";
import type {
  CandidateFieldFormValues,
  CandidateFieldSection,
  CandidateFieldValue,
} from "@/features/candidate-fields/types/candidate-fields.types";
import { buildCandidatePatchFromFormValues } from "@/features/candidate-fields/utils/apply-candidate-field-rules";
import { applyCandidateNameFieldChange } from "@/features/candidate-fields/utils/candidate-name-field-change";
import {
  areCandidateProfilesEqual,
  areFormValuesEqual,
  candidateToFormValues,
} from "@/features/candidate-fields/utils/candidate-field-mapper";
import {
  localizeValidationError,
  validateCandidateForm,
} from "@/features/candidate-fields/utils/field-validation";
import type { AnalyticsProcessRules } from "@/features/analytics/services/analytics-process-rules.service";
import { usePermission } from "@/features/auth/context/permission-context";
import { useSession } from "@/features/auth/context/session-context";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import { useDetailBreadcrumbLabel } from "@/hooks/use-detail-breadcrumb-label";
import { syncCandidateInCache } from "@/lib/demo/sync-query-cache";
import { fadeIn } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/constants/routes";

interface CandidateProfilePageProps {
  candidateId: string;
  processRules: Pick<AnalyticsProcessRules, "requireRejectionReason">;
}

/** Field sections intentionally hidden on the profile; «Військовий облік» stays visible. */
const HIDDEN_PROFILE_SECTIONS: CandidateFieldSection[] = [
  "personal",
  "contact",
  "experience",
  "skills",
  "security",
  "salary",
  "custom",
];

function CandidateProfilePage({ candidateId, processRules }: CandidateProfilePageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("candidates.profile");
  const tActions = useTranslations("common.actions");
  const tFormErrors = useTranslations("candidateForm.errors");
  const { candidate: stored, isLoading } = useCandidate(candidateId);
  const restrictedQuery = useRestrictedCandidate(candidateId, !stored && !isLoading);
  const { session } = useSession();
  const { updateCandidate } = useWorkflowActions();
  const deleteCandidateMutation = useDeleteCandidateMutation();
  const canDeleteCandidates = usePermission("delete_candidates");
  const canChangeStage = usePermission("change_candidate_stage");
  const markSeen = useCandidateSeenStore((state) => state.markSeen);
  const rules = useCandidateFieldRules();
  const visibleFields = useVisibleCandidateFields();
  const [draft, setDraft] = useState<Candidate | null>(stored ?? null);
  const [formValues, setFormValues] = useState<CandidateFieldFormValues>(() =>
    stored ? candidateToFormValues(stored) : {}
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useDetailBreadcrumbLabel(
    pathname,
    draft?.fullName ?? stored?.fullName ?? restrictedQuery.data?.fullName
  );

  useEffect(() => {
    if (stored) {
      markSeen(candidateId);
    }
    // Only the candidate id should retrigger "seen"; object identity changes
    // on every merged query result.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateId, markSeen, stored?.id]);

  useEffect(() => {
    if (!stored || isEditing) {
      return;
    }

    setDraft((current) => {
      if (current && areCandidateProfilesEqual(current, stored)) {
        return current;
      }
      return stored;
    });

    const nextFormValues = candidateToFormValues(stored);
    setFormValues((current) =>
      areFormValuesEqual(current, nextFormValues) ? current : nextFormValues
    );
  }, [stored, isEditing]);

  const handleFieldChange = (key: string, value: CandidateFieldValue) => {
    setFormValues((current) => {
      const next = {
        ...current,
        ...applyCandidateNameFieldChange(current, key, value),
      };
      if (key === "isRecommended" && value !== true) {
        next.recommenderFullName = "";
      }
      return next;
    });
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleStageChange = useCallback(
    async (stage: CandidateStage) => {
      // `stored` can lag behind the detail cache after a stage move, so compare
      // against the draft that we update on every successful change.
      if (!stored || !draft || stage === draft.stage) {
        return;
      }

      if (stage === "security_check") {
        const securityStatus = draft.automation?.securityCheck?.status;
        if (securityStatus !== "created" && securityStatus !== "approved") {
          toast.error(t("toast.securityCheckRequired"));
          return;
        }
      }

      setIsUpdatingStage(true);
      try {
        const updated = await updateCandidate(candidateId, { stage });
        if (updated) {
          syncCandidateInCache(updated);
          setDraft(updated);
          setFormValues(candidateToFormValues(updated));
          markSeen(candidateId);
          toast.success(t("toast.pipelineUpdated"));
        }
      } finally {
        setIsUpdatingStage(false);
      }
    },
    [candidateId, draft, markSeen, stored, t, updateCandidate]
  );

  const handleReject = useCallback(
    async ({ id, label }: { id: CandidateRejectionReasonId; label: string }) => {
      if (!stored || !draft) {
        return;
      }

      setIsUpdatingStage(true);
      try {
        const updated = await updateCandidate(candidateId, {
          stage: "rejected",
          rejectionReasonId: id,
          rejectionReasonLabel: label,
        });
        if (updated) {
          syncCandidateInCache(updated);
          setDraft(updated);
          setFormValues(candidateToFormValues(updated));
          markSeen(candidateId);
          toast.success(t("toast.rejected"));
        }
      } finally {
        setIsUpdatingStage(false);
      }
    },
    [candidateId, draft, markSeen, stored, t, updateCandidate]
  );

  const handleSave = async () => {
    if (!stored || !draft) return;

    const nextErrors = Object.fromEntries(
      Object.entries(validateCandidateForm(visibleFields, formValues)).map(([key, message]) => [
        key,
        localizeValidationError(message, tFormErrors),
      ])
    );
    if (formValues.isRecommended === true && !String(formValues.recommenderFullName ?? "").trim()) {
      nextErrors.recommenderFullName = tFormErrors("required");
    }
    if (formValues.stage === "rejected") {
      const rejectionReason = String(
        formValues.rejectionReasonId ?? formValues.rejectionReasonLabel ?? ""
      ).trim();
      if (processRules.requireRejectionReason && !rejectionReason) {
        nextErrors.rejectionReasonId = tFormErrors("required");
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const { patch, warnings } = buildCandidatePatchFromFormValues(formValues, rules, stored);

    const nextCandidate = {
      ...draft,
      ...patch,
    } as Candidate;
    const stageChanged = nextCandidate.stage !== stored.stage;

    await updateCandidate(candidateId, patch);
    if (!stageChanged) {
      await recordCandidateInteraction({
        id: `interaction-${crypto.randomUUID()}`,
        candidateId,
        type: "profile_updated",
        actorId: session?.user.id ?? "system",
        actorName: session?.user.fullName ?? "System",
        createdAt: new Date().toISOString(),
        stage: nextCandidate.stage,
      });
    }
    setDraft(nextCandidate);
    setIsEditing(false);
    markSeen(candidateId);

    if (stageChanged) {
      toast.success(t("toast.pipelineUpdated"));
    } else {
      toast.success(t("toast.changesSaved"));
    }

    warnings.forEach((warning) => toast.warning(warning));
  };

  const handleCancel = () => {
    if (stored) {
      setDraft(stored);
      setFormValues(candidateToFormValues(stored));
      setErrors({});
    }
    setIsEditing(false);
  };

  const handleInteractionCandidateChange = useCallback(
    (updated: Candidate) => {
      setDraft(updated);
      setFormValues(candidateToFormValues(updated));
      markSeen(candidateId);
    },
    [candidateId, markSeen]
  );

  const handleDelete = async () => {
    const removed = await deleteCandidateMutation.mutateAsync(candidateId);
    if (removed) {
      toast.success(t("toast.deleted"));
      router.push(ROUTES.CANDIDATES);
    }
  };

  if (isLoading || (!stored && restrictedQuery.isLoading)) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 pb-8">
        <div className="h-32 animate-pulse rounded-2xl bg-muted/40" />
        <div className="h-64 animate-pulse rounded-2xl bg-muted/30" />
      </div>
    );
  }

  if (!stored && restrictedQuery.data) {
    return <CandidateRestrictedProfile profile={restrictedQuery.data} />;
  }

  if (!stored || !draft) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-20 text-center">
        <p className="text-lg font-semibold text-foreground">{t("notFound.title")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("notFound.description")}</p>
        <Button className="mt-4 rounded-xl" onClick={() => router.push(ROUTES.CANDIDATES)}>
          {t("notFound.back")}
        </Button>
      </div>
    );
  }

  return (
    <TooltipProvider delay={200}>
      <motion.div
        className="mx-auto max-w-5xl space-y-6 pb-8"
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        variants={fadeIn}
      >
        <CandidateProfileHeader
          candidate={draft}
          isEditing={isEditing}
          onToggleEdit={() => setIsEditing((value) => !value)}
          canDelete={canDeleteCandidates}
          onDelete={() => setDeleteDialogOpen(true)}
          isDeleting={deleteCandidateMutation.isPending}
        />

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("delete.title")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("delete.description", { name: draft.fullName })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteDialogOpen(false)}>
                {tActions("cancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => void handleDelete()}
              >
                {t("delete.confirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <ProfileSection
          title={t("sections.recruitmentProgress.title")}
          description={t("sections.recruitmentProgress.description")}
        >
          <RecruitmentProgress
            currentStage={draft.stage}
            interactions={draft.interactions}
            canChangeStage={canChangeStage}
            isUpdatingStage={isUpdatingStage}
            onStageChange={(stage) => void handleStageChange(stage)}
            onReject={canChangeStage ? (reason) => void handleReject(reason) : undefined}
          />
        </ProfileSection>

        <CandidateSummarySection candidate={draft} />

        <RecruitmentActionsSection candidate={draft} />

        <CandidateKeywordsSection
          candidate={draft}
          onCandidateChange={handleInteractionCandidateChange}
        />

        <CandidateAssignmentSection candidate={draft} />

        <CandidateInteractionSection
          candidate={draft}
          onCandidateChange={handleInteractionCandidateChange}
        />

        <CandidateMeetingsSection candidate={draft} />

        <CandidateQuestionnaireSection candidate={draft} />

        <DynamicCandidateProfileSections
          values={formValues}
          isEditing={isEditing}
          errors={errors}
          onChange={handleFieldChange}
          excludeFieldKeys={["risk"]}
          excludeSections={HIDDEN_PROFILE_SECTIONS}
          excludeCandidateId={candidateId}
        />

        <ProfileSection
          title={t("sections.documents.title")}
          description={t("sections.documents.description")}
        >
          <CandidateDocumentsSection
            candidateId={candidateId}
            candidateName={draft.fullName}
          />
        </ProfileSection>

        <CandidateNotesSection
          candidate={draft}
          onCandidateChange={handleInteractionCandidateChange}
        />

        <CandidateRecommendSection candidate={draft} />

        {isEditing && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "sticky bottom-4 flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur-md"
            )}
          >
            <Button variant="outline" className="rounded-xl" onClick={handleCancel}>
              {tActions("cancel")}
            </Button>
            <Button className="rounded-xl" onClick={handleSave}>
              {tActions("saveShort")}
            </Button>
          </motion.div>
        )}
      </motion.div>
    </TooltipProvider>
  );
}

export { CandidateProfilePage };
