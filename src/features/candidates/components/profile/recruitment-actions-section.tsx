"use client";

import { useState } from "react";
import {
  CalendarClockIcon,
  CheckCircle2Icon,
  ClipboardListIcon,
  ShieldCheckIcon,
  UploadCloudIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { OnboardingDrawer } from "@/features/candidates/components/profile/onboarding-drawer";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import { SecurityCheckDrawer } from "@/features/candidates/components/profile/security-check-drawer";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import { cn } from "@/lib/utils";

interface RecruitmentActionsSectionProps {
  candidate: Candidate;
}

interface ActionConfig {
  id: string;
  label: string;
  description: string;
  icon: typeof ShieldCheckIcon;
  iconClassName: string;
  disabled?: boolean;
  completed?: boolean;
  completedLabel?: string;
  completedMeta?: string;
  onClick?: () => void;
}

function RecruitmentActionsSection({ candidate }: RecruitmentActionsSectionProps) {
  const t = useTranslations("candidates.automation.actions");
  const { approveSecurityCheck, updateCandidate } = useWorkflowActions();

  const [securityDrawerOpen, setSecurityDrawerOpen] = useState(false);
  const [onboardingDrawerOpen, setOnboardingDrawerOpen] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  const securityCreated = candidate.automation.securityCheck.status === "created";
  const securityApproved = candidate.automation.securityCheck.status === "approved";
  const isRejected = candidate.stage === "rejected";

  const handleApproveSecurity = async () => {
    setIsApproving(true);
    try {
      const updated = approveSecurityCheck(candidate.id);
      if (!updated) {
        toast.error(t("securityCheck.approveError"));
        return;
      }
      toast.success(t("securityCheck.approveSuccess"));
    } finally {
      setIsApproving(false);
    }
  };

  const handleRejectSecurity = async () => {
    setIsRejecting(true);
    try {
      const updated = await updateCandidate(candidate.id, {
        stage: "rejected",
        rejectionReasonId: "security_failed",
        rejectionReasonLabel: t("securityCheck.failedReason"),
      });
      if (!updated) {
        toast.error(t("securityCheck.rejectError"));
        return;
      }
      toast.success(t("securityCheck.rejectSuccess"));
    } finally {
      setIsRejecting(false);
    }
  };

  const actions: ActionConfig[] = [
    {
      id: "security-check",
      label: t("securityCheck.label"),
      description: t("securityCheck.description"),
      icon: ShieldCheckIcon,
      iconClassName: "bg-warning/15 text-warning",
      disabled: securityCreated || securityApproved,
      completed: securityCreated || securityApproved,
      completedLabel: securityApproved
        ? t("securityCheck.approved")
        : t("securityCheck.completed"),
      completedMeta: candidate.automation.securityCheck.jiraKey,
      onClick: () => setSecurityDrawerOpen(true),
    },
    {
      id: "onboarding",
      label: t("onboarding.label"),
      description: t("onboarding.description"),
      icon: ClipboardListIcon,
      iconClassName: "bg-success/15 text-success",
      onClick: () => setOnboardingDrawerOpen(true),
    },
    {
      id: "cleverstaff",
      label: t("cleverStaff.label"),
      description: t("cleverStaff.description"),
      icon: UploadCloudIcon,
      iconClassName: "bg-muted text-muted-foreground",
      disabled: true,
    },
    {
      id: "interview",
      label: t("interview.label"),
      description: t("interview.description"),
      icon: CalendarClockIcon,
      iconClassName: "bg-[#a855f7]/15 text-[#a855f7]",
      disabled: true,
    },
  ];

  return (
    <>
      <ProfileSection title={t("title")} description={t("description")}>
        <div className="grid gap-3 sm:grid-cols-2">
          {actions.map((action) => {
            const Icon = action.icon;
            const isCompleted = action.completed;

            return (
              <Button
                key={action.id}
                variant="outline"
                disabled={Boolean(action.disabled || isCompleted)}
                onClick={action.onClick}
                className={cn(
                  "h-auto min-h-[88px] flex-col items-start gap-3 rounded-xl border-border/80 p-4 text-left whitespace-normal",
                  isCompleted &&
                    "cursor-default border-success/30 bg-success/5 hover:bg-success/5",
                  action.disabled && !isCompleted && "opacity-60"
                )}
              >
                <div className="flex w-full items-start gap-3">
                  <div
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      isCompleted ? "bg-success/15 text-success" : action.iconClassName
                    )}
                  >
                    {isCompleted ? (
                      <CheckCircle2Icon className="size-5" aria-hidden />
                    ) : (
                      <Icon className="size-5" aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">
                      {isCompleted ? action.completedLabel : action.label}
                    </p>
                    {isCompleted && action.completedMeta ? (
                      <p className="mt-0.5 font-mono text-xs font-semibold text-success">
                        {action.completedMeta}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {action.description}
                      </p>
                    )}
                  </div>
                </div>
              </Button>
            );
          })}
        </div>
      </ProfileSection>

      {securityCreated && !securityApproved && !isRejected ? (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            className="rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={isApproving || isRejecting}
            onClick={() => void handleRejectSecurity()}
          >
            {t("securityCheck.reject")}
          </Button>
          <Button
            className="rounded-xl"
            disabled={isApproving || isRejecting}
            onClick={() => void handleApproveSecurity()}
          >
            {t("securityCheck.approve")}
          </Button>
        </div>
      ) : null}

      <SecurityCheckDrawer
        open={securityDrawerOpen}
        onOpenChange={setSecurityDrawerOpen}
        candidate={candidate}
      />

      <OnboardingDrawer
        open={onboardingDrawerOpen}
        onOpenChange={setOnboardingDrawerOpen}
        candidate={candidate}
      />
    </>
  );
}

export { RecruitmentActionsSection };
