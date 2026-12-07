"use client";

import { Card } from "@/components/ui/card";
import { SourceBadge } from "@/features/xray/components/source-badge";
import type { XRaySearchResult } from "@/features/xray/types/xray.types";
import { cn } from "@/lib/utils";

interface ResultCardProps {
  result: XRaySearchResult;
  selected: boolean;
  onSelect: (result: XRaySearchResult) => void;
}

export function ResultCard({ result, selected, onSelect }: ResultCardProps) {
  return (
    <Card
      interactive
      className={cn(
        "p-4 sm:p-5",
        selected && "border-primary ring-2 ring-primary/20"
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(result)}
        className="block w-full min-w-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <div className="flex items-start justify-end">
          <SourceBadge
            label={result.sourceLabel}
            status={result.status}
            compact
          />
        </div>
        <h3 className="mt-2 break-words text-base font-medium leading-snug text-foreground sm:text-lg">
          {result.title}
        </h3>
        {result.snippet ? (
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
            {result.snippet}
          </p>
        ) : null}
        {result.matchedSkills.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {result.mandatoryMatchedSkills.map((skill) => (
              <span
                key={`m-${skill}`}
                className="max-w-full break-words rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground"
              >
                {skill} ✓
              </span>
            ))}
            {result.optionalMatchedSkills.map((skill) => (
              <span
                key={`o-${skill}`}
                className="max-w-full break-words rounded-md border border-border bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : null}
        {result.matchReasons.length > 0 ? (
          <p className="mt-3 break-words text-xs text-muted-foreground">
            {result.matchReasons.join(" · ")}
          </p>
        ) : null}
      </button>
    </Card>
  );
}
