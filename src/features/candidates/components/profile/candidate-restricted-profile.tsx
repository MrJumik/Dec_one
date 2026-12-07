"use client";

import Link from "next/link";
import { ArrowLeftIcon, LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import type { RestrictedCandidateProfile } from "@/features/candidates/types/restricted-candidate.types";
import { ROUTES } from "@/lib/constants/routes";

interface CandidateRestrictedProfileProps {
  profile: RestrictedCandidateProfile;
}

/** Identity-only view for candidates outside the caller's base or data scope. */
function CandidateRestrictedProfile({ profile }: CandidateRestrictedProfileProps) {
  const t = useTranslations("candidates.profile");
  const tSummary = useTranslations("candidates.profile.sections.candidateSummary");

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 rounded-xl text-muted-foreground hover:text-foreground"
        render={<Link href={ROUTES.CANDIDATES} />}
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t("backToCandidates")}
      </Button>

      <ProfileSection
        title={t("restricted.title")}
        description={t("restricted.description")}
        action={<LockIcon className="size-4 text-muted-foreground" aria-hidden />}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {tSummary("name")}
            </p>
            <p className="mt-1 font-medium text-foreground">{profile.fullName}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {tSummary("recruiter")}
            </p>
            <p className="mt-1 font-medium text-foreground">{profile.recruiter}</p>
          </div>
        </div>
      </ProfileSection>
    </div>
  );
}

export { CandidateRestrictedProfile };
