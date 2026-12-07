"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CopyIcon, ExternalLinkIcon, FileTextIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { StageBadge } from "@/features/candidates/components/stage-badge";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useIsNewCandidate } from "@/hooks/use-is-new-candidate";
import { copyToClipboard } from "@/features/candidates/utils/clipboard";
import { ROUTES } from "@/lib/constants/routes";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface PipelinePreviewProps {
  candidate: Candidate | null;
  onClose: () => void;
  className?: string;
}

function PipelinePreviewContent({
  candidate,
  onClose,
}: {
  candidate: Candidate;
  onClose: () => void;
}) {
  const tPreview = useTranslations("pipeline.preview");
  const tLabels = useTranslations("common.labels");
  const tCopy = useTranslations("common.copy");
  const tTable = useTranslations("candidates.table");
  const tToast = useTranslations("toast");
  const tAria = useTranslations("common.aria");
  const isNew = useIsNewCandidate(candidate.id, candidate.poolStatus);

  const handleCopy = async (text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) toast.success(tToast("copied"));
    else toast.error(tToast("copyFailed"));
  };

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
            </div>
            <p className="text-sm text-muted-foreground">{candidate.position}</p>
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
        <PreviewField label={tTable("phone")} value={candidate.phone} />
        <PreviewField label={tTable("position")} value={candidate.position} />
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {tTable("currentStage")}
          </dt>
          <dd className="mt-1.5">
            <StageBadge stage={candidate.stage} size="sm" />
          </dd>
        </div>
        <PreviewField label={tTable("recruiter")} value={candidate.recruiter} />
      </dl>

      <div>
        <dt className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {tLabels("documents")}
        </dt>
        {candidate.documents.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tPreview("noDocuments")}</p>
        ) : (
          <ul className="space-y-2">
            {candidate.documents.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2"
              >
                <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{doc.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{doc.fileName}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Separator className="bg-border" />

      <div className="flex flex-col gap-2">
        <Link
          href={ROUTES.CANDIDATE(candidate.id)}
          className={cn(buttonVariants({ size: "sm" }), "w-full rounded-xl")}
        >
          <ExternalLinkIcon className="size-4" aria-hidden />
          {tCopy("openProfile")}
        </Link>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="rounded-xl"
            size="sm"
            onClick={() => void handleCopy(candidate.fullName)}
          >
            <CopyIcon className="size-4" aria-hidden />
            {tCopy("copyName")}
          </Button>
          <Button
            variant="outline"
            className="rounded-xl"
            size="sm"
            onClick={() => void handleCopy(candidate.phone)}
          >
            <CopyIcon className="size-4" aria-hidden />
            {tCopy("copyPhone")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function PreviewField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

function PipelinePreview({ candidate, onClose, className }: PipelinePreviewProps) {
  const tPreview = useTranslations("pipeline.preview");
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
            "hidden w-[320px] shrink-0 rounded-2xl border border-border/80 bg-card/80 p-5 backdrop-blur-sm xl:block",
            className
          )}
          aria-label={tPreview("ariaLabel")}
        >
          <PipelinePreviewContent candidate={candidate} onClose={onClose} />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export { PipelinePreview, PipelinePreviewContent };
