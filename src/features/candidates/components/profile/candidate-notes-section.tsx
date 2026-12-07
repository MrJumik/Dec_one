"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/features/auth/context/session-context";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import { recordCandidateInteraction } from "@/features/candidates/services/candidate.service";
import { useCandidateSeenStore } from "@/features/candidates/stores/candidate-seen.store";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";

interface CandidateNotesSectionProps {
  candidate: Candidate;
  onCandidateChange: (candidate: Candidate) => void;
}

function CandidateNotesSection({
  candidate,
  onCandidateChange,
}: CandidateNotesSectionProps) {
  const notes = candidate.notes ?? "";
  const t = useTranslations("candidates.profile");
  const tActions = useTranslations("common.actions");
  const { session } = useSession();
  const { updateCandidate } = useWorkflowActions();
  const markSeen = useCandidateSeenStore((state) => state.markSeen);
  const [draftNotes, setDraftNotes] = useState(notes);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateCandidate(candidate.id, { notes: draftNotes.trim() || undefined });
      const interaction = await recordCandidateInteraction({
        id: `interaction-${crypto.randomUUID()}`,
        candidateId: candidate.id,
        type: "profile_updated",
        actorId: session?.user.id ?? "system",
        actorName: session?.user.fullName ?? "System",
        createdAt: new Date().toISOString(),
        stage: candidate.stage,
        details: t("sections.recruiterNotes"),
      });
      markSeen(candidate.id);
      onCandidateChange({
        ...candidate,
        notes: draftNotes.trim(),
        interactions: [...(candidate.interactions ?? []), interaction],
      });
      toast.success(t("toast.changesSaved"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ProfileSection title={t("sections.recruiterNotes")}>
      <div className="space-y-3">
        <Label htmlFor="candidate-notes" className="sr-only">
          {t("sections.recruiterNotes")}
        </Label>
        <Textarea
          id="candidate-notes"
          value={draftNotes}
          onChange={(event) => setDraftNotes(event.target.value)}
          placeholder={t("notesPlaceholder")}
          className="min-h-[120px] rounded-xl bg-muted/20"
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            className="rounded-xl"
            disabled={isSaving || draftNotes.trim() === notes.trim()}
            onClick={() => void handleSave()}
          >
            {tActions("saveShort")}
          </Button>
        </div>
      </div>
    </ProfileSection>
  );
}

export { CandidateNotesSection };
