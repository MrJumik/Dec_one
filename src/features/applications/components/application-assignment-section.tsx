"use client";

import { format } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import { AlertCircleIcon, BriefcaseIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { APPLICATION_OWNER_OPTIONS } from "@/features/applications/constants/application-owners";
import { ApplicationResponsibleRecruiterSection } from "@/features/applications/components/application-responsible-recruiter-section";
import type { Application } from "@/features/applications/types/application.types";
import type { ApplicationOwner } from "@/features/applications/types/application.types";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import { cn } from "@/lib/utils";

interface ApplicationAssignmentSectionProps {
  application: Application;
  canTake: boolean;
  canReassign: boolean;
  showProcessingInfo: boolean;
  isTakingIntoWork?: boolean;
  onTakeIntoWork: () => Promise<boolean>;
  onReassign: (owner: ApplicationOwner) => void;
}

function ApplicationAssignmentSection({
  application,
  canTake,
  canReassign,
  showProcessingInfo,
  isTakingIntoWork = false,
  onTakeIntoWork,
  onReassign,
}: ApplicationAssignmentSectionProps) {
  const t = useTranslations("applications.ownership");
  const tStatus = useTranslations("applications.status");
  const prefersReducedMotion = useReducedMotion();

  const handleTakeIntoWork = async () => {
    const success = await onTakeIntoWork();
    if (success) {
      toast.success(t("takeSuccess"));
      return;
    }

    toast.error(t("takeFailed"));
  };

  const statusStyles = {
    new: "border-info/30 bg-info/10 text-info",
    assigned: "border-primary/30 bg-primary/10 text-primary",
    under_review: "border-warning/30 bg-warning/10 text-warning",
    approved: "border-success/30 bg-success/10 text-success",
    rejected: "border-destructive/30 bg-destructive/10 text-destructive",
    needs_info: "border-primary/30 bg-primary/10 text-primary",
    archived: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
    duplicate: "border-warning/30 bg-warning/10 text-warning",
  } as const;

  if (application.owner) {
    return (
      <div className="space-y-4">
        {showProcessingInfo ? (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            <p className="text-sm text-foreground">
              {t("processingInfo", { name: application.owner.name })}
            </p>
          </motion.div>
        ) : null}

        <ApplicationResponsibleRecruiterSection application={application} />

        <ProfileSection title={t("currentStatus")} description={t("description")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className={cn(
                "inline-flex rounded-lg border px-2.5 py-1 text-xs font-semibold",
                statusStyles[application.status]
              )}
            >
              {tStatus(application.status)}
            </span>
            {application.assignedAt ? (
              <p className="text-sm text-muted-foreground">
                {t("assignedOn")}: {format(new Date(application.assignedAt), "PPp")}
              </p>
            ) : null}
          </div>

          {canReassign ? (
            <div className="mt-4 border-t border-border/60 pt-4">
              <Select
                onValueChange={(value) => {
                  const owner = APPLICATION_OWNER_OPTIONS.find((item) => item.id === value);
                  if (owner) {
                    onReassign(owner);
                    toast.success(t("reassignSuccess", { name: owner.name }));
                  }
                }}
              >
                <SelectTrigger className="w-full rounded-xl sm:max-w-xs">
                  <SelectValue placeholder={t("reassignPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {APPLICATION_OWNER_OPTIONS.map((owner) => (
                    <SelectItem key={owner.id} value={owner.id}>
                      {owner.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </ProfileSection>
      </div>
    );
  }

  return (
    <ProfileSection title={t("title")} description={t("unassignedDescription")}>
      <div className="space-y-4">
        <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("currentStatus")}
          </p>
          <p className="mt-3">
            <span
              className={cn(
                "inline-flex rounded-lg border px-2.5 py-1 text-xs font-semibold",
                statusStyles[application.status]
              )}
            >
              {tStatus(application.status)}
            </span>
          </p>
        </div>

        <Button
          className="rounded-xl"
          disabled={!canTake || isTakingIntoWork}
          onClick={() => void handleTakeIntoWork()}
        >
          <BriefcaseIcon className="size-4" aria-hidden />
          {t("takeIntoWork")}
        </Button>
      </div>
    </ProfileSection>
  );
}

export { ApplicationAssignmentSection };
