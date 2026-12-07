"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { SECURITY_BOARD_OPTIONS } from "@/features/candidates/constants/automation.constants";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import type { Candidate } from "@/features/candidates/types/candidate.types";

interface SecurityCheckDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <p className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2 text-sm font-medium text-foreground">
        {value}
      </p>
    </div>
  );
}

function SecurityCheckDrawer({ open, onOpenChange, candidate }: SecurityCheckDrawerProps) {
  const t = useTranslations("candidates.automation.securityCheck");
  const tLabels = useTranslations("common.labels");
  const tActions = useTranslations("common.actions");

  const { startSecurityCheck } = useWorkflowActions();
  const [securityBoard, setSecurityBoard] = useState<string>(SECURITY_BOARD_OPTIONS[0]);
  const [description, setDescription] = useState(() =>
    t("defaultDescription", { name: candidate.fullName, position: candidate.position })
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async () => {
    setIsSubmitting(true);
    try {
      const result = await startSecurityCheck(candidate.id, {
        securityBoard,
        description,
      });

      if (!result) {
        toast.error(t("toast.error"));
        return;
      }

      toast.success(t("toast.created", { jiraKey: result.jiraKey }));
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden border-border bg-card p-0 sm:max-w-[520px]"
      >
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <SheetTitle className="text-lg font-semibold">{t("title")}</SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <ReadOnlyField label={t("candidateName")} value={candidate.fullName} />
            <ReadOnlyField label={tLabels("phone")} value={candidate.phone} />
            <ReadOnlyField label={tLabels("position")} value={candidate.position} />
            <ReadOnlyField label={tLabels("recruiter")} value={candidate.recruiter} />

            <div className="space-y-1.5">
              <Label>{t("securityBoard")}</Label>
              <Select value={securityBoard} onValueChange={(value) => value && setSecurityBoard(value)}>
                <SelectTrigger className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SECURITY_BOARD_OPTIONS.map((board) => (
                    <SelectItem key={board} value={board}>
                      {board}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{tLabels("description")}</Label>
              <Textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="min-h-[120px] rounded-xl"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
            <Button
              variant="outline"
              className="rounded-xl"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              {tActions("cancel")}
            </Button>
            <Button className="rounded-xl" disabled={isSubmitting} onClick={handleCreate}>
              {isSubmitting ? (
                <Spinner size="sm" className="text-current" />
              ) : (
                tActions("createTask")
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export { SecurityCheckDrawer };
