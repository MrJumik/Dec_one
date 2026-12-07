"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { GoogleSheetsPreviewCandidate } from "@/lib/google/google-sheets.types";
import { ROUTES } from "@/lib/constants/routes";

interface GoogleSheetsPreviewTableProps {
  candidates: GoogleSheetsPreviewCandidate[];
  selectedRowIds: string[];
  onToggleRow: (rowId: string, checked: boolean) => void;
  onToggleAll: (checked: boolean) => void;
}

function GoogleSheetsPreviewTable({
  candidates,
  selectedRowIds,
  onToggleRow,
  onToggleAll,
}: GoogleSheetsPreviewTableProps) {
  const tSheets = useTranslations("integrations.googleSheets");
  const selectableCandidates = candidates.filter((candidate) => candidate.importStatus === "new");
  const allSelected =
    selectableCandidates.length > 0 &&
    selectableCandidates.every((candidate) => selectedRowIds.includes(candidate.id));

  if (candidates.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border/70 bg-muted/10 px-4 py-8 text-center text-sm text-muted-foreground">
        {tSheets("preview.empty")}
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/70">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                checked={allSelected}
                onCheckedChange={(checked) => onToggleAll(Boolean(checked))}
                aria-label={tSheets("preview.selectAll")}
              />
            </TableHead>
            <TableHead>{tSheets("preview.columns.fullName")}</TableHead>
            <TableHead>{tSheets("preview.columns.phone")}</TableHead>
            <TableHead>{tSheets("preview.columns.email")}</TableHead>
            <TableHead>{tSheets("preview.columns.appliedPosition")}</TableHead>
            <TableHead>{tSheets("preview.columns.submissionDate")}</TableHead>
            <TableHead className="w-[160px]">{tSheets("preview.columns.status")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {candidates.map((candidate) => {
            const isSelectable = candidate.importStatus === "new";
            const isSelected = selectedRowIds.includes(candidate.id);

            return (
              <TableRow key={candidate.id}>
                <TableCell>
                  <Checkbox
                    checked={isSelected}
                    disabled={!isSelectable}
                    onCheckedChange={(checked) => onToggleRow(candidate.id, Boolean(checked))}
                    aria-label={tSheets("preview.selectRow", { name: candidate.fullName || candidate.id })}
                  />
                </TableCell>
                <TableCell className="font-medium text-foreground">
                  {candidate.fullName || "—"}
                </TableCell>
                <TableCell>{candidate.phone || "—"}</TableCell>
                <TableCell>{candidate.email || "—"}</TableCell>
                <TableCell>{candidate.appliedPosition || "—"}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {candidate.submissionDate || "—"}
                </TableCell>
                <TableCell>
                  {candidate.importStatus === "duplicate" ? (
                    <div className="space-y-1">
                      <Badge variant="warning" size="sm">
                        {tSheets("preview.alreadyExists")}
                      </Badge>
                      {candidate.duplicateApplicationId ? (
                        <Link
                          href={ROUTES.APPLICATION(candidate.duplicateApplicationId)}
                          className="block text-xs font-medium text-primary hover:underline"
                        >
                          {tSheets("preview.viewExisting")}
                        </Link>
                      ) : null}
                    </div>
                  ) : candidate.importStatus === "imported" ? (
                    <div className="space-y-1">
                      <Badge variant="success" size="sm">
                        {tSheets("preview.imported")}
                      </Badge>
                      {candidate.importedApplicationId ? (
                        <Link
                          href={ROUTES.APPLICATION(candidate.importedApplicationId)}
                          className="block text-xs font-medium text-primary hover:underline"
                        >
                          {tSheets("preview.viewImported")}
                        </Link>
                      ) : null}
                    </div>
                  ) : candidate.importStatus === "failed" ? (
                    <Badge variant="destructive" size="sm">
                      {candidate.error ?? tSheets("preview.failed")}
                    </Badge>
                  ) : (
                    <Badge variant="info" size="sm">
                      {tSheets("preview.newBadge")}
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export { GoogleSheetsPreviewTable };
