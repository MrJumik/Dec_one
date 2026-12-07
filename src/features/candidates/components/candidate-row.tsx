"use client";

import { format, parseISO } from "date-fns";
import { useRouter } from "next/navigation";
import { CopyIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CandidateActions } from "@/features/candidates/components/candidate-actions";
import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { DuplicateIndicator } from "@/components/shared/duplicate-indicator";
import { ReferralBadge } from "@/features/candidates/components/referral-badge";
import { StageBadge } from "@/features/candidates/components/stage-badge";
import {
  CANDIDATE_TABLE_COLUMN_IDS,
  type CandidateTableColumnId,
} from "@/features/candidates/types/candidate-table-preferences.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useIsNewCandidate } from "@/hooks/use-is-new-candidate";
import { useClipboardCopy } from "@/hooks/use-clipboard-copy";
import { ROUTES } from "@/lib/constants/routes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTableCell, DataTableRow } from "@/components/shared/data-table";
import { cn } from "@/lib/utils";

interface CandidateRowProps {
  candidate: Candidate;
  isSelected: boolean;
  onSelect: (candidate: Candidate) => void;
  visibleColumns?: readonly CandidateTableColumnId[];
}

interface CandidateCellDefinition {
  className?: string;
  content: ReactNode;
}

function CandidateRow({
  candidate,
  isSelected,
  onSelect,
  visibleColumns = CANDIDATE_TABLE_COLUMN_IDS,
}: CandidateRowProps) {
  const router = useRouter();
  const t = useTranslations("candidates.table");
  const tPreview = useTranslations("candidates.preview");
  const isNew = useIsNewCandidate(candidate.id, candidate.poolStatus);
  const copy = useClipboardCopy();

  const cells: Record<CandidateTableColumnId, CandidateCellDefinition> = {
    fullName: {
      content: (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-foreground">{candidate.fullName}</span>
          {isNew && (
            <Badge className="rounded-md border-primary/30 bg-primary/15 px-1.5 py-0 text-[10px] font-semibold tracking-wide text-primary uppercase">
              {t("new")}
            </Badge>
          )}
          <ReferralBadge candidate={candidate} />
          <DuplicateIndicator candidate={candidate} />
        </div>
      ),
    },
    fullNameEn: {
      className: "text-muted-foreground",
      content: <span className="block max-w-[180px] truncate">{candidate.fullNameEn}</span>,
    },
    age: {
      className: "text-muted-foreground",
      content: candidate.age,
    },
    phone: {
      className: "text-muted-foreground",
      content: candidate.phone,
    },
    position: {
      content: <span className="block max-w-[180px] truncate text-foreground">{candidate.position}</span>,
    },
    recruiter: {
      className: "text-muted-foreground",
      content: candidate.recruiter || "—",
    },
    currentStage: {
      content: <StageBadge stage={candidate.stage} size="sm" />,
    },
    createdAt: {
      className: "text-muted-foreground",
      content: format(parseISO(candidate.createdAt), "MMM d, yyyy"),
    },
  };

  return (
    <DataTableRow
      data-state={isSelected ? "selected" : undefined}
      className={cn(
        "group/row cursor-pointer border-border/60 transition-colors duration-150",
        isSelected
          ? "bg-primary/8 hover:bg-primary/10 ring-1 ring-inset ring-primary/20"
          : "hover:bg-muted/40"
      )}
      onClick={() => onSelect(candidate)}
      onDoubleClick={() => router.push(ROUTES.CANDIDATE(candidate.id))}
      aria-selected={isSelected}
    >
      <DataTableCell>
        <CandidateAvatar
          initials={candidate.initials}
          avatarDataUrl={candidate.avatarDataUrl}
          avatarUrl={candidate.avatarUrl}
          avatarColor={candidate.avatarColor}
          className="size-8 rounded-lg"
          fallbackClassName="rounded-lg text-xs font-semibold text-white"
          alt={candidate.fullName}
        />
      </DataTableCell>
      {visibleColumns.map((columnId) => {
        const cell = cells[columnId];
        if (!cell) return null;

        return (
          <DataTableCell key={columnId} className={cell.className}>
            {cell.content}
          </DataTableCell>
        );
      })}
      <DataTableCell className="text-right">
        <div
          className="flex items-center justify-end gap-1 opacity-0 transition-opacity duration-150 group-hover/row:opacity-100 group-focus-within/row:opacity-100"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <Button
            variant="ghost"
            size="sm"
            className="h-8 rounded-lg px-2 text-xs"
            onClick={() => void copy(candidate.fullName)}
            aria-label={tPreview("copyName")}
          >
            <CopyIcon className="size-3.5" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 rounded-lg px-2 text-xs"
            onClick={() => void copy(candidate.phone)}
            aria-label={tPreview("copyPhone")}
          >
            <CopyIcon className="size-3.5" aria-hidden />
          </Button>
          <CandidateActions candidateId={candidate.id} candidateName={candidate.fullName} />
        </div>
      </DataTableCell>
    </DataTableRow>
  );
}

export { CandidateRow };
