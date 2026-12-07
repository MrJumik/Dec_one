"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import {
  recordCandidateInteraction,
  updateCandidateRecord,
} from "@/features/candidates/services/candidate.service";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";
import {
  addCandidateKeyword,
  removeCandidateKeyword,
  renameCandidateKeyword,
} from "@/features/candidates/utils/candidate-keywords";
import { usePermission } from "@/features/auth/context/permission-context";
import { useSession } from "@/features/auth/context/session-context";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";

interface CandidateKeywordsSectionProps {
  candidate: Candidate;
  onCandidateChange?: (candidate: Candidate) => void;
}

function CandidateKeywordsSection({
  candidate,
  onCandidateChange,
}: CandidateKeywordsSectionProps) {
  const t = useTranslations("candidates.profile.interactions");
  const { session } = useSession();
  const canEdit = usePermission("edit_candidates");
  const { updateCandidate } = useWorkflowActions();

  const [keywordDraft, setKeywordDraft] = useState("");
  const [editingKeyword, setEditingKeyword] = useState<string | null>(null);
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

  const keywords = candidate.keywords ?? [];

  const persistKeywords = async (
    next: string[],
    type: CandidateInteraction["type"],
    details: string
  ) => {
    setIsSaving(true);
    try {
      const persisted = await updateCandidateRecord(
        candidate.id,
        { keywords: next },
        actor,
        candidate
      );
      const interaction = await recordCandidateInteraction({
        id: `interaction-${crypto.randomUUID()}`,
        candidateId: candidate.id,
        type,
        actorId: actor.userId,
        actorName: actor.userName,
        createdAt: new Date().toISOString(),
        stage: candidate.stage,
        details,
      });
      const updated = await updateCandidate(candidate.id, { keywords: next });
      onCandidateChange?.({
        ...(updated ?? persisted ?? candidate),
        keywords: next,
        interactions: [...(candidate.interactions ?? []), interaction],
      });
    } catch {
      toast.error(t("errors.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddKeyword = () => {
    const next = addCandidateKeyword(keywords, keywordDraft);
    setKeywordDraft("");
    if (next.length !== keywords.length) {
      void persistKeywords(next, "keyword_added", next.at(-1) ?? "");
    }
  };

  return (
    <ProfileSection title={t("keywords")}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {keywords.map((keyword) => (
            <span
              key={keyword}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs"
            >
              {editingKeyword === keyword ? (
                <Input
                  autoFocus
                  defaultValue={keyword}
                  disabled={isSaving}
                  onBlur={(event) => {
                    const next = renameCandidateKeyword(keywords, keyword, event.target.value);
                    setEditingKeyword(null);
                    if (next.join("|") !== keywords.join("|")) {
                      void persistKeywords(next, "keyword_updated", keyword);
                    }
                  }}
                  className="h-6 w-28 rounded-full px-2 text-xs"
                />
              ) : (
                <button
                  type="button"
                  disabled={!canEdit || isSaving}
                  onClick={() => setEditingKeyword(keyword)}
                >
                  {keyword}
                </button>
              )}
              {canEdit ? (
                <button
                  type="button"
                  aria-label={t("removeKeyword", { keyword })}
                  disabled={isSaving}
                  onClick={() =>
                    void persistKeywords(
                      removeCandidateKeyword(keywords, keyword),
                      "keyword_removed",
                      keyword
                    )
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  ×
                </button>
              ) : null}
            </span>
          ))}
        </div>
        {canEdit ? (
          <div className="flex gap-2">
            <Input
              value={keywordDraft}
              placeholder={t("keywordPlaceholder")}
              onChange={(event) => setKeywordDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAddKeyword();
                }
              }}
            />
            <Button
              variant="outline"
              disabled={isSaving || !keywordDraft.trim()}
              onClick={handleAddKeyword}
            >
              {t("addKeyword")}
            </Button>
          </div>
        ) : null}
      </div>
    </ProfileSection>
  );
}

export { CandidateKeywordsSection };
