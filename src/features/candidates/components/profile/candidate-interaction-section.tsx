"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/features/auth/context/session-context";
import { usePermission } from "@/features/auth/context/permission-context";
import { getCandidateBase } from "@/features/candidates/constants/candidate-bases";
import { type Candidate, type CandidateStage } from "@/features/candidates/types/candidate.types";
import { useAccessibleBases } from "@/features/candidates/hooks/use-candidate-bases";
import {
  recordCandidateInteraction,
  updateCandidateRecord,
} from "@/features/candidates/services/candidate.service";
import { resolveStageDisplayLabel } from "@/features/pipeline/constants/pipeline-stages";
import { usePipelineStages } from "@/features/pipeline/hooks/use-pipeline-stages";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";

interface CandidateInteractionSectionProps {
  candidate: Candidate;
  onCandidateChange?: (candidate: Candidate) => void;
}

function formatTimestamp(value: string): string {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function CandidateInteractionSection({ candidate, onCandidateChange }: CandidateInteractionSectionProps) {
  const t = useTranslations("candidates.profile.interactions");
  const tStages = useTranslations("stages");
  const { session } = useSession();
  const canEdit = usePermission("edit_candidates");
  const accessibleBases = useAccessibleBases();
  const { updateCandidate } = useWorkflowActions();
  const { stages } = usePipelineStages(candidate.base);

  const [commentDraft, setCommentDraft] = useState("");
  const [commentStage, setCommentStage] = useState<CandidateStage>(candidate.stage);
  const [isSaving, setIsSaving] = useState(false);

  const actor: WorkflowActor = useMemo(
    () => ({
      userId: session?.user.id ?? "system",
      userName: session?.user.fullName ?? "System",
      userInitials: "",
      userAvatarColor: "bg-muted",
    }),
    [session?.user.id, session?.user.fullName]
  );

  const stageOptions = useMemo(() => {
    const options = stages
      .filter((stage) => stage.isActive || stage.id === candidate.stage)
      .map((stage) => ({
        value: stage.id as CandidateStage,
        label: resolveStageDisplayLabel(
          stage,
          (key) => tStages(key as never),
          (key) => tStages.has(key as never)
        ),
      }));
    if (!options.some((option) => option.value === candidate.stage)) {
      options.unshift({ value: candidate.stage, label: tStages(candidate.stage) });
    }
    return options;
  }, [candidate.stage, stages, tStages]);
  const interactions = useMemo(() => candidate.interactions ?? [], [candidate.interactions]);
  // Stage history is surfaced in the recruitment progress bar.
  const createdStage = useMemo<CandidateStage>(() => {
    const firstStageChange = [...interactions]
      .filter((interaction) => interaction.type === "stage_changed" && interaction.stage)
      .sort(
        (left, right) =>
          new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
      )[0];
    return firstStageChange?.stage ?? "created";
  }, [interactions]);

  const handleBaseChange = async (base: string | null) => {
    if (!base || base === candidate.base) return;
    setIsSaving(true);
    try {
      const persisted = await updateCandidateRecord(candidate.id, { base }, actor, candidate);
      const interaction = await recordCandidateInteraction({
        id: `interaction-${crypto.randomUUID()}`,
        candidateId: candidate.id,
        type: "base_changed",
        actorId: actor.userId,
        actorName: actor.userName,
        createdAt: new Date().toISOString(),
        stage: candidate.stage,
        fromBase: candidate.base,
        toBase: base,
        details: `${getCandidateBase(candidate.base).name} → ${getCandidateBase(base).name}`,
      });
      const updated = await updateCandidate(candidate.id, { base });
      onCandidateChange?.({
        ...(updated ?? persisted ?? candidate),
        base,
        interactions: [...(candidate.interactions ?? []), interaction],
      });
      toast.success(t("toast.baseChanged"));
    } catch {
      toast.error(t("errors.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddComment = async () => {
    const content = commentDraft.trim();
    if (!content) return;

    setIsSaving(true);
    try {
      const interaction = await recordCandidateInteraction({
        id: `interaction-${crypto.randomUUID()}`,
        candidateId: candidate.id,
        type: "comment_added",
        actorId: actor.userId,
        actorName: actor.userName,
        createdAt: new Date().toISOString(),
        stage: commentStage,
        targetStage: commentStage,
        content,
      });
      onCandidateChange?.({
        ...candidate,
        interactions: [...(candidate.interactions ?? []), interaction],
      });
      setCommentDraft("");
      toast.success(t("toast.commentAdded"));
    } catch {
      toast.error(t("errors.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ProfileSection title={t("title")} description={t("description")}>
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">{t("base")}</p>
            {canEdit && accessibleBases.length > 1 ? (
              <Select value={candidate.base} disabled={isSaving} onValueChange={(value) => void handleBaseChange(value)}>
                <SelectTrigger className="h-9 rounded-lg">
                  <SelectValue>{getCandidateBase(candidate.base).name}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {accessibleBases.map((base) => (
                    <SelectItem key={base.id} value={base.id}>
                      {base.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Badge variant="outline">{getCandidateBase(candidate.base).name}</Badge>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">{t("stageAtCreation")}</p>
            <Badge variant="outline">{tStages(createdStage)}</Badge>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground">{t("addComment")}</p>
          <Select value={commentStage} onValueChange={(value) => setCommentStage(value as CandidateStage)}>
            <SelectTrigger className="h-9 rounded-lg">
              <SelectValue>{tStages(commentStage)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {stageOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            value={commentDraft}
            placeholder={t("commentPlaceholder")}
            onChange={(event) => setCommentDraft(event.target.value)}
          />
          <Button disabled={isSaving || !commentDraft.trim()} onClick={() => void handleAddComment()}>
            {t("saveComment")}
          </Button>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground">{t("history")}</p>
          {interactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <ol className="space-y-2">
              {[...interactions].reverse().map((interaction) => (
                <li
                  key={interaction.id}
                  className="rounded-xl border border-border/60 bg-background/40 px-4 py-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-foreground">{t(`types.${interaction.type}` as never)}</span>
                    <span className="text-xs text-muted-foreground">
                      {interaction.actorName} · {formatTimestamp(interaction.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {interaction.stage ? `${t("stage")}: ${tStages(interaction.stage)}` : ""}
                    {interaction.details ? ` · ${interaction.details}` : ""}
                  </p>
                  {interaction.content ? (
                    <p className="mt-2 whitespace-pre-wrap text-foreground">{interaction.content}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </ProfileSection>
  );
}

export { CandidateInteractionSection };
