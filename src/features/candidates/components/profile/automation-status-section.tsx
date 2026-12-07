"use client";

import {
  CloudIcon,
  ShieldCheckIcon,
  UploadCloudIcon,
  UserCheckIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { CandidateAutomationState } from "@/features/candidates/types/automation.types";
import { cn } from "@/lib/utils";

interface AutomationStatusSectionProps {
  automation: CandidateAutomationState;
  className?: string;
}

interface StatusRowProps {
  icon: typeof ShieldCheckIcon;
  iconClassName: string;
  label: string;
  status: React.ReactNode;
  meta?: React.ReactNode;
}

function StatusRow({ icon: Icon, iconClassName, label, status, meta }: StatusRowProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/10 px-4 py-3">
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl",
          iconClassName
        )}
      >
        <Icon className="size-4" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">{status}</div>
        {meta && <div className="mt-1.5 text-xs text-muted-foreground">{meta}</div>}
      </div>
    </div>
  );
}

function AutomationStatusSection({ automation, className }: AutomationStatusSectionProps) {
  const t = useTranslations("candidates.automation.status");
  const securityCreated = automation.securityCheck.status === "created";
  const onboardingCreated = automation.onboarding.status === "created";

  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)}>
      <StatusRow
        icon={ShieldCheckIcon}
        iconClassName="bg-warning/15 text-warning"
        label={t("securityCheck")}
        status={
          <>
            <Badge variant={securityCreated ? "success" : "secondary"} size="sm">
              {securityCreated ? t("created") : t("pending")}
            </Badge>
            {securityCreated && automation.securityCheck.jiraKey && (
              <span className="font-mono text-xs font-semibold text-foreground">
                {automation.securityCheck.jiraKey}
              </span>
            )}
          </>
        }
        meta={
          securityCreated && automation.securityCheck.securityBoard
            ? t("board", { board: automation.securityCheck.securityBoard })
            : t("noJiraTask")
        }
      />

      <StatusRow
        icon={UserCheckIcon}
        iconClassName="bg-success/15 text-success"
        label={t("onboarding")}
        status={
          <>
            <Badge variant={onboardingCreated ? "success" : "secondary"} size="sm">
              {onboardingCreated ? t("created") : t("pending")}
            </Badge>
            {onboardingCreated && automation.onboarding.jiraKey && (
              <span className="font-mono text-xs font-semibold text-foreground">
                {automation.onboarding.jiraKey}
              </span>
            )}
          </>
        }
        meta={
          onboardingCreated && automation.onboarding.subtasks?.length
            ? t("subtasksCreated", { count: automation.onboarding.subtasks.length })
            : t("noOnboarding")
        }
      />

      <StatusRow
        icon={UploadCloudIcon}
        iconClassName="bg-muted text-muted-foreground"
        label={t("cleverStaff")}
        status={
          <Badge variant="secondary" size="sm">
            {automation.cleverStaff.exported ? t("exported") : t("notExported")}
          </Badge>
        }
        meta={t("exportSoon")}
      />

      <StatusRow
        icon={CloudIcon}
        iconClassName="bg-info/15 text-info"
        label={t("googleDrive")}
        status={
          <Badge variant={automation.googleDrive.connected ? "info" : "secondary"} size="sm">
            {automation.googleDrive.connected ? t("connected") : t("disconnected")}
          </Badge>
        }
        meta={t("driveLinked")}
      />
    </div>
  );
}

export { AutomationStatusSection };
