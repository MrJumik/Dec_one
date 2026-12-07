"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CopyIcon, ExternalLinkIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { ReferralBadge } from "@/features/candidates/components/referral-badge";
import { StageBadge } from "@/features/candidates/components/stage-badge";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  getProfileUrlLabel,
  getSafeProfileUrl,
} from "@/features/candidates/utils/candidate-profile-url";
import { isReferralSource } from "@/features/candidates/utils/referral-utils";
import { useIsNewCandidate } from "@/hooks/use-is-new-candidate";
import { useClipboardCopy } from "@/hooks/use-clipboard-copy";
import { ROUTES } from "@/lib/constants/routes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface CandidateQuickPreviewProps {
  candidate: Candidate | null;
  onClose: () => void;
  className?: string;
}

function PreviewContent({
  candidate,
  onClose,
}: {
  candidate: Candidate;
  onClose: () => void;
}) {
  const tLabels = useTranslations("common.labels");
  const tCopy = useTranslations("common.copy");
  const tTable = useTranslations("candidates.table");
  const tPreview = useTranslations("candidates.preview");
  const tReferral = useTranslations("candidates.referral");
  const tReferralSources = useTranslations("candidates.referral.sources");
  const tAria = useTranslations("common.aria");
  const tEmpty = useTranslations("common.empty");
  const isNew = useIsNewCandidate(candidate.id, candidate.poolStatus);
  const copy = useClipboardCopy();
  const profileUrl = getSafeProfileUrl(candidate.profileUrl);
  const profileLabel = getProfileUrlLabel(candidate.profileUrl);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <CandidateAvatar
            initials={candidate.initials}
            avatarDataUrl={candidate.avatarDataUrl}
            avatarUrl={candidate.avatarUrl}
            avatarColor={candidate.avatarColor}
            className="size-12 rounded-xl"
            fallbackClassName="rounded-xl text-sm font-semibold text-white"
            alt={candidate.fullName}
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-foreground">{candidate.fullName}</h3>
              {isNew && (
                <Badge className="rounded-md border-primary/30 bg-primary/15 px-1.5 py-0 text-[10px] font-semibold tracking-wide text-primary uppercase">
                  {tLabels("new")}
                </Badge>
              )}
              <ReferralBadge candidate={candidate} />
            </div>
            <p className="text-sm font-normal text-muted-foreground">{candidate.position}</p>
          </div>
        </div>
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={tAria("closePreview")}
          className="size-8 shrink-0 rounded-lg"
          onClick={onClose}
        >
          <XIcon className="size-4" />
        </IconButton>
      </div>

      <Separator className="bg-border" />

      <dl className="space-y-4">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {tTable("fullNameEn")}
          </dt>
          <dd className="mt-1 text-sm font-medium text-foreground">
            {candidate.fullNameEn}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {tTable("phone")}
          </dt>
          <dd className="mt-1 text-sm font-medium text-foreground">
            {candidate.phone || tEmpty("emDash")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {tLabels("email")}
          </dt>
          <dd className="mt-1 text-sm font-medium text-foreground">{candidate.email}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {tReferral("fields.source")}
          </dt>
          <dd className="mt-1 text-sm font-medium text-foreground">
            {candidate.source ? tReferralSources(candidate.source) : tEmpty("emDash")}
          </dd>
        </div>
        {profileUrl !== null && profileLabel !== null ? (
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {tPreview("sourceProfile")}
            </dt>
            <dd className="mt-1 text-sm font-medium">
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-primary hover:underline"
              >
                {profileLabel}
              </a>
            </dd>
          </div>
        ) : null}
        {isReferralSource(candidate.source) ? (
          <>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tReferral("fields.employeeName")}
              </dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {candidate.referralEmployeeName?.trim() || tEmpty("emDash")}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tReferral("fields.department")}
              </dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {candidate.referralDepartment?.trim() || tEmpty("emDash")}
              </dd>
            </div>
            {candidate.referralNotes ? (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {tReferral("fields.notes")}
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">{candidate.referralNotes}</dd>
              </div>
            ) : null}
          </>
        ) : null}
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {tTable("recruiter")}
          </dt>
          <dd className="mt-1 text-sm font-medium text-foreground">{candidate.recruiter}</dd>
        </div>
        <div className="flex flex-wrap gap-4">
          <div>
            <dt className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {tTable("currentStage")}
            </dt>
            <dd>
              <StageBadge stage={candidate.stage} size="sm" />
            </dd>
          </div>
        </div>
      </dl>

      <Separator className="bg-border" />

      <div className="flex flex-col gap-2">
        <Button className="w-full rounded-xl" size="sm" render={<Link href={ROUTES.CANDIDATE(candidate.id)} />}>
          <ExternalLinkIcon className="size-4" aria-hidden />
          {tCopy("openProfile")}
        </Button>
        {profileUrl !== null ? (
          <Button
            variant="secondary"
            className="w-full rounded-xl"
            size="sm"
            render={<a href={profileUrl} target="_blank" rel="noopener noreferrer" />}
          >
            <ExternalLinkIcon className="size-4" aria-hidden />
            {tPreview("openSourceProfile")}
          </Button>
        ) : null}
        <Button
          variant="outline"
          className="w-full rounded-xl"
          size="sm"
          onClick={() => void copy(candidate.fullName)}
        >
          <CopyIcon className="size-4" aria-hidden />
          {tCopy("copyName")}
        </Button>
        {candidate.phone ? (
          <Button
            variant="outline"
            className="w-full rounded-xl"
            size="sm"
            onClick={() => void copy(candidate.phone)}
          >
            <CopyIcon className="size-4" aria-hidden />
            {tCopy("copyPhone")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function CandidateQuickPreview({
  candidate,
  onClose,
  className,
}: CandidateQuickPreviewProps) {
  const tPreview = useTranslations("candidates.preview");
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      {candidate && (
        <motion.aside
          key={candidate.id}
          initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, x: 16 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className={cn(
            "hidden w-[320px] shrink-0 rounded-2xl border border-border/80 bg-card/80 p-5 backdrop-blur-sm lg:block",
            className
          )}
          aria-label={tPreview("ariaLabel")}
        >
          <PreviewContent candidate={candidate} onClose={onClose} />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export { CandidateQuickPreview, PreviewContent };
