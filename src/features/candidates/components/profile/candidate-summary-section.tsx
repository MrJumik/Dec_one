"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  getProfileUrlLabel,
  getSafeProfileUrl,
} from "@/features/candidates/utils/candidate-profile-url";
import { fadeIn } from "@/lib/motion/presets";

interface CandidateSummarySectionProps {
  candidate: Candidate;
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

function SummaryLinkField({ label, href, value }: { label: string; href: string; value: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        title={href}
        className="block truncate text-sm font-medium text-primary hover:underline"
      >
        {value}
      </a>
    </div>
  );
}

function CandidateSummarySection({ candidate }: CandidateSummarySectionProps) {
  const t = useTranslations("candidates.profile");
  const tEmpty = useTranslations("common.empty");
  const tSeniority = useTranslations("analytics.seniority");
  const tSources = useTranslations("analytics.sources");
  const tRejectionReasons = useTranslations("analytics.rejectionReasons");
  const prefersReducedMotion = useReducedMotion();
  const profileUrl = getSafeProfileUrl(candidate.profileUrl);
  const profileLabel = getProfileUrlLabel(candidate.profileUrl);

  const sourceLabel = useMemo(() => {
    const sourceId = candidate.sourceId ?? candidate.source;
    if (!sourceId) return null;
    if (sourceId === "other") {
      return candidate.sourceLabel?.trim() || tSources("other");
    }
    const key =
      sourceId === "work_ua"
        ? "workUa"
        : sourceId === "linkedin"
          ? "linkedin"
          : sourceId === "djinni"
            ? "djinni"
            : sourceId === "referral"
              ? "referral"
              : sourceId === "telegram"
                ? "telegram"
                : sourceId === "website"
                  ? "website"
                  : null;
    return key ? tSources(key as never) : sourceId;
  }, [candidate.source, candidate.sourceId, candidate.sourceLabel, tSources]);

  const seniorityLabel = useMemo(() => {
    if (!candidate.seniority) return null;
    return tSeniority(candidate.seniority as never);
  }, [candidate.seniority, tSeniority]);

  const rejectionReasonLabel = useMemo(() => {
    const reasonId = candidate.rejectionReasonId ?? candidate.rejectionReasonLabel;
    if (!reasonId) return null;
    const key =
      reasonId === "not_suitable"
        ? "notSuitable"
        : reasonId === "declined"
          ? "declined"
          : reasonId === "no_response"
            ? "noResponse"
            : reasonId === "security_failed"
              ? "securityFailed"
              : reasonId === "counter_offer"
                ? "counterOffer"
                : reasonId === "compensation"
                  ? "compensation"
                  : reasonId === "experience_mismatch"
                    ? "experienceMismatch"
                    : reasonId === "no_interest"
                      ? "noInterest"
                      : reasonId === "position_closed"
                        ? "positionClosed"
                        : reasonId === "other"
                          ? "other"
                          : null;
    return key ? tRejectionReasons(key as never) : reasonId;
  }, [candidate.rejectionReasonId, candidate.rejectionReasonLabel, tRejectionReasons]);

  return (
    <motion.div
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <ProfileSection
        title={t("sections.candidateSummary.title")}
        description={t("sections.candidateSummary.description")}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryField label={t("sections.candidateSummary.name")} value={candidate.fullName} />
          <div className="space-y-1">
            <Label className="text-xs font-medium text-muted-foreground">
              {t("sections.candidateSummary.nameEn")}
            </Label>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-foreground">{candidate.fullNameEn}</p>
              <Badge variant="secondary" className="rounded-md px-1.5 py-0 text-[10px] font-medium">
                {candidate.fullNameEnSource === "manual"
                  ? t("sections.candidateSummary.nameEnManual")
                  : t("sections.candidateSummary.nameEnAuto")}
              </Badge>
            </div>
          </div>
          <SummaryField
            label={t("sections.candidateSummary.phone")}
            value={candidate.phone || tEmpty("emDash")}
          />
          <SummaryField
            label={t("sections.candidateSummary.age")}
            value={candidate.age > 0 ? String(candidate.age) : tEmpty("emDash")}
          />
          <SummaryField label={t("sections.candidateSummary.position")} value={candidate.position} />
          <SummaryField label={t("sections.candidateSummary.recruiter")} value={candidate.recruiter} />
          {seniorityLabel ? <SummaryField label="Seniority" value={seniorityLabel} /> : null}
          {sourceLabel ? <SummaryField label="Source" value={sourceLabel} /> : null}
          {rejectionReasonLabel ? (
            <SummaryField label="Rejection reason" value={rejectionReasonLabel} />
          ) : null}
          {profileUrl !== null && profileLabel !== null ? (
            <SummaryLinkField
              label={t("sections.candidateSummary.sourceProfile")}
              href={profileUrl}
              value={profileLabel}
            />
          ) : null}
        </div>
      </ProfileSection>
    </motion.div>
  );
}

export { CandidateSummarySection };
