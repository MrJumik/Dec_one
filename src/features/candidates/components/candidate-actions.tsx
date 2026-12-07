"use client";

import Link from "next/link";
import { ExternalLinkIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface CandidateActionsProps {
  candidateId: string;
  candidateName: string;
  className?: string;
}

function CandidateActions({ candidateId, candidateName, className }: CandidateActionsProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-end opacity-0 transition-opacity duration-150 group-hover/row:opacity-100 group-focus-within/row:opacity-100",
        className
      )}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <Button
        variant="ghost"
        size="sm"
        className="h-8 rounded-lg px-2.5 text-xs font-medium"
        aria-label={`Open ${candidateName}`}
        render={<Link href={ROUTES.CANDIDATE(candidateId)} />}
      >
        <ExternalLinkIcon className="size-3.5" aria-hidden />
        Open
      </Button>
    </div>
  );
}

export { CandidateActions };
