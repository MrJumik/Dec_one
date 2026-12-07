"use client";

import { format, parseISO } from "date-fns";
import { useTranslations } from "next-intl";

import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface CandidateAssignedRecruiterSectionProps {
  candidate: Candidate;
}

function CandidateAssignedRecruiterSection({
  candidate,
}: CandidateAssignedRecruiterSectionProps) {
  const t = useTranslations("candidates.assignment");

  const owner = candidate.owner;
  const roleLabel = useRoleLabel(owner?.role ?? "recruiter");
  if (!owner || candidate.poolStatus !== "assigned") {
    return null;
  }

  const assignedDate = owner.assignedAt
    ? format(parseISO(owner.assignedAt), "d MMM yyyy")
    : candidate.createdAt
      ? format(parseISO(candidate.createdAt), "d MMM yyyy")
      : null;

  const initials =
    owner.initials ??
    owner.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <ProfileSection title={t("assignedTitle")} description={t("assignedDescription")}>
      <div className="flex items-start gap-4 rounded-xl border border-border/70 bg-muted/10 p-4">
        <Avatar className="size-12 rounded-xl">
          <AvatarFallback
            className={cn(
              "rounded-xl text-sm font-semibold text-white",
              owner.avatarColor ?? candidate.avatarColor
            )}
          >
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 space-y-1">
          <p className="text-base font-semibold text-foreground">{owner.name}</p>
          <p className="text-sm text-muted-foreground">{roleLabel}</p>
          {assignedDate ? (
            <p className="pt-1 text-sm text-muted-foreground">
              {t("assignedOn")}: <span className="font-medium text-foreground">{assignedDate}</span>
            </p>
          ) : null}
        </div>
      </div>
    </ProfileSection>
  );
}

export { CandidateAssignedRecruiterSection };
