"use client";

import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SourceBadge } from "@/features/xray/components/source-badge";
import type { XRaySearchResult } from "@/features/xray/types/xray.types";
import { inferXRayLocation } from "@/features/xray/utils/enrich";
import { XRAY_SOURCE_LABELS } from "@/features/xray/utils/sources";

interface CandidatePreviewProps {
  result: XRaySearchResult | null;
  locations: string[];
  onClose: () => void;
  onOpenOriginal: (result: XRaySearchResult) => void;
}

export function CandidatePreview({
  result,
  locations,
  onClose,
  onOpenOriginal,
}: CandidatePreviewProps) {
  const t = useTranslations("xray.preview");
  const tStatus = useTranslations("xray.status");
  const isSnapshot = Boolean(
    result && (result.isGeneratedSnapshot || result.status === "generated")
  );

  const statusText = result
    ? t(
        result.status === "live"
          ? "live"
          : result.status === "generated"
            ? "generated"
            : result.status === "unavailable"
              ? "unavailable"
              : "unknown"
      )
    : "";
  const location = result
    ? inferXRayLocation(`${result.title} ${result.snippet}`, locations)
    : null;

  return (
    <Dialog open={Boolean(result)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden p-4 sm:p-6">
        {result ? (
          <>
            <DialogHeader>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {isSnapshot ? t("snapshot") : t("candidate")}
              </p>
              <DialogTitle className="break-words pr-8 text-lg sm:text-xl">
                {result.title}
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2">
                <SourceBadge
                  label={result.sourceLabel}
                  status={result.status}
                />
                <span>
                  {XRAY_SOURCE_LABELS[result.sourceId] ?? result.sourceLabel}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
              {isSnapshot ? (
                <p className="rounded-xl border border-warning/20 bg-warning/10 px-3 py-2 text-sm text-warning">
                  ⚠ {t("snapshotWarning")}
                </p>
              ) : null}

              <p className="text-sm text-muted-foreground">{statusText}</p>

              {location ? (
                <p className="text-sm text-foreground">
                  {t("location")}: {location}
                </p>
              ) : null}

              {result.matchedSkills.length > 0 ? (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {t("skills")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.mandatoryMatchedSkills.map((skill) => (
                      <Badge key={`m-${skill}`}>{skill} ✓</Badge>
                    ))}
                    {result.optionalMatchedSkills.map((skill) => (
                      <Badge key={`o-${skill}`} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("info")}
                </p>
                {result.snippet ? (
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {result.snippet}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("noInfo")}
                  </p>
                )}
              </div>

              {result.matchReasons.length > 0 ? (
                <p className="text-xs text-muted-foreground">
                  {result.matchReasons.join(" · ")}
                </p>
              ) : null}

              <p className="text-xs text-muted-foreground">
                {tStatus(result.status)} · {result.domain}
              </p>
            </div>

            <DialogFooter>
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onOpenOriginal(result)}
                className={buttonVariants({ size: "lg", className: "w-full justify-center sm:w-auto" })}
              >
                {t("openOriginal")} ↗
              </a>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
