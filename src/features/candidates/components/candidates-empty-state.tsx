"use client";

import { SearchXIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CandidatesEmptyStateProps {
  onClearFilters?: () => void;
  onAddCandidate?: () => void;
  className?: string;
}

function CandidatesEmptyState({
  onClearFilters,
  onAddCandidate,
  className,
}: CandidatesEmptyStateProps) {
  const t = useTranslations("candidates");
  const tCommon = useTranslations("common");

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-card/40 px-6 py-16 text-center",
        className
      )}
    >
      <div className="flex size-16 items-center justify-center rounded-2xl bg-muted/60 ring-1 ring-border/60">
        <SearchXIcon className="size-7 text-muted-foreground" aria-hidden />
      </div>
      <div className="mt-5 max-w-md space-y-2">
        <h3 className="text-lg font-semibold tracking-tight text-foreground">
          {t("empty.title")}
        </h3>
        <p className="text-sm font-normal text-muted-foreground">{t("empty.description")}</p>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {onClearFilters && (
          <Button variant="outline" size="sm" className="rounded-xl" onClick={onClearFilters}>
            {tCommon("actions.clearFilters")}
          </Button>
        )}
        {onAddCandidate && (
          <Button size="sm" className="rounded-xl" onClick={onAddCandidate}>
            {t("addCandidate")}
          </Button>
        )}
      </div>
    </div>
  );
}

export { CandidatesEmptyState };
