"use client";

import { useEffect, useMemo, useState } from "react";
import { UserPlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import { useSelectableVacancies } from "@/features/candidates/hooks/use-selectable-vacancies";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useSession } from "@/features/auth/context/session-context";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";

interface CandidateRecommendSectionProps {
  candidate: Candidate;
}

interface CandidateRecommendDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
}

function CandidateRecommendDialog({
  open,
  onOpenChange,
  candidate,
}: CandidateRecommendDialogProps) {
  const t = useTranslations("candidates.profile.recommend");
  const tActions = useTranslations("common.actions");
  const { session } = useSession();
  const { createRecommendation } = useWorkflowActions();
  const vacancies = useSelectableVacancies();

  const [recommendedBy, setRecommendedBy] = useState("");
  const [position, setPosition] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const positionOptions = useMemo(() => {
    const names = new Set(vacancies.map((vacancy) => vacancy.name).filter(Boolean));
    if (candidate.position) names.add(candidate.position);
    if (position) names.add(position);
    return Array.from(names);
  }, [candidate.position, position, vacancies]);

  useEffect(() => {
    if (!open) return;
    setRecommendedBy(session?.user.fullName ?? "");
    setPosition(candidate.position ?? "");
    setComment("");
    setIsSubmitting(false);
  }, [candidate.position, open, session?.user.fullName]);

  const phone = candidate.phone.trim();
  const canSubmit = Boolean(recommendedBy.trim() && phone);

  const handleSubmit = () => {
    if (!canSubmit) return;

    setIsSubmitting(true);
    try {
      const referral = createRecommendation({
        candidateName: candidate.fullName,
        candidatePhone: phone,
        recommendedBy: recommendedBy.trim(),
        suggestedPosition: position.trim() || undefined,
        comment: comment.trim() || undefined,
        importSource: "manual",
      });

      if (!referral) {
        toast.error(t("error"));
        return;
      }

      toast.success(t("success"));
      onOpenChange(false);
    } catch {
      toast.error(t("error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">{t("candidate")}</Label>
            <Input value={candidate.fullName} readOnly className="rounded-xl" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">{t("phone")}</Label>
            <Input value={candidate.phone} readOnly className="rounded-xl" />
            {!phone ? <p className="text-xs text-destructive">{t("phoneRequired")}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              {t("recommendedBy")}
            </Label>
            <Input
              value={recommendedBy}
              onChange={(event) => setRecommendedBy(event.target.value)}
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">{t("position")}</Label>
            <Select
              value={position}
              onValueChange={(value) => {
                if (value) setPosition(value);
              }}
            >
              <SelectTrigger className="w-full rounded-xl">
                <SelectValue placeholder={t("positionPlaceholder")}>{position}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {positionOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">{t("comment")}</Label>
            <Textarea
              value={comment}
              placeholder={t("commentPlaceholder")}
              onChange={(event) => setComment(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            {tActions("cancel")}
          </Button>
          <Button
            type="button"
            className="rounded-xl"
            disabled={!canSubmit || isSubmitting}
            onClick={handleSubmit}
          >
            {t("submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CandidateRecommendSection({ candidate }: CandidateRecommendSectionProps) {
  const t = useTranslations("candidates.profile.recommend");
  const [open, setOpen] = useState(false);

  return (
    <>
      <ProfileSection title={t("sectionTitle")} description={t("sectionDescription")}>
        <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-muted/15 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">{t("sectionHint")}</p>
          <Button className="shrink-0 rounded-xl" onClick={() => setOpen(true)}>
            <UserPlusIcon className="size-4" aria-hidden />
            {t("button")}
          </Button>
        </div>
      </ProfileSection>

      <CandidateRecommendDialog open={open} onOpenChange={setOpen} candidate={candidate} />
    </>
  );
}

export { CandidateRecommendSection };
