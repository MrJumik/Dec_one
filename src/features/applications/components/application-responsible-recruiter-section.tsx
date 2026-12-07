"use client";

import { format, parseISO } from "date-fns";
import { useTranslations } from "next-intl";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import type { Application } from "@/features/applications/types/application.types";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { cn } from "@/lib/utils";

interface ApplicationResponsibleRecruiterSectionProps {
  application: Application;
}

function ApplicationResponsibleRecruiterSection({
  application,
}: ApplicationResponsibleRecruiterSectionProps) {
  const t = useTranslations("applications.ownership");

  const owner = application.owner;
  const roleLabel = useRoleLabel(owner?.role ?? "recruiter");
  if (!owner) {
    return null;
  }

  const assignedDate = application.assignedAt
    ? format(parseISO(application.assignedAt), "d MMM yyyy")
    : null;
  return (
    <ProfileSection title={t("responsibleRecruiter")} description={t("responsibleRecruiterDescription")}>
      <div className="flex items-start gap-4 rounded-xl border border-border/70 bg-muted/10 p-4">
        <Avatar className="size-12 rounded-xl">
          <AvatarFallback
            className={cn(
              "rounded-xl text-sm font-semibold text-white",
              owner.avatarColor ?? "bg-primary/15 text-primary"
            )}
          >
            {owner.initials}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 space-y-1">
          <p className="text-base font-semibold text-foreground">{owner.name}</p>
          <p className="text-sm text-muted-foreground">{roleLabel}</p>
          {assignedDate ? (
            <p className="pt-1 text-sm text-muted-foreground">
              {t("assignedOn")}:{" "}
              <span className="font-medium text-foreground">{assignedDate}</span>
            </p>
          ) : null}
        </div>
      </div>
    </ProfileSection>
  );
}

export { ApplicationResponsibleRecruiterSection };
