"use client";

import { useMemo } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CheckIcon, PlusIcon, Settings2Icon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { CandidatePagination } from "@/features/candidates/components/candidate-pagination";
import { CandidateRow } from "@/features/candidates/components/candidate-row";
import { CandidatesEmptyState } from "@/features/candidates/components/candidates-empty-state";
import {
  CANDIDATE_TABLE_COLUMN_IDS,
  CANDIDATE_TABLE_COLUMN_LABEL_KEYS,
  isCandidateTableColumnId,
  type CandidateTableColumnId,
} from "@/features/candidates/types/candidate-table-preferences.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  DataTable,
  DataTableHead,
  DataTableHeader,
  Table,
  TableBody,
} from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface CandidateTableProps {
  candidates: Candidate[];
  selectedId: string | null;
  onSelect: (candidate: Candidate) => void;
  onClearFilters?: () => void;
  onAddCandidate?: () => void;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  visibleColumns?: readonly CandidateTableColumnId[];
  onCustomizeColumns?: () => void;
  columnEditMode?: boolean;
  hiddenColumns?: readonly CandidateTableColumnId[];
  onToggleColumnEditMode?: () => void;
  onReorderColumns?: (columnId: CandidateTableColumnId, overColumnId: CandidateTableColumnId) => void;
  onToggleColumnVisibility?: (columnId: CandidateTableColumnId) => void;
  className?: string;
}

interface SortableColumnHeadProps {
  columnId: CandidateTableColumnId;
  label: string;
  isEditing: boolean;
  onHide?: (columnId: CandidateTableColumnId) => void;
}

function SortableColumnHead({
  columnId,
  label,
  isEditing,
  onHide,
}: SortableColumnHeadProps) {
  const t = useTranslations("candidates.table");
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: columnId,
    disabled: !isEditing,
  });

  return (
    <DataTableHead
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative group/head",
        isEditing && "cursor-grab select-none active:cursor-grabbing",
        isDragging && "z-20 bg-muted"
      )}
      aria-label={isEditing ? t("dragColumn", { column: label }) : undefined}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="truncate">{label}</span>
        {isEditing && onHide ? (
          <button
            type="button"
            aria-label={t("hideColumn", { column: label })}
            className="rounded p-0.5 text-muted-foreground opacity-60 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover/head:opacity-100"
            onClick={(event) => {
              event.stopPropagation();
              onHide(columnId);
            }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <XIcon className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
    </DataTableHead>
  );
}

function CandidateTable({
  candidates,
  selectedId,
  onSelect,
  onClearFilters,
  onAddCandidate,
  page,
  pageSize,
  onPageChange,
  visibleColumns = CANDIDATE_TABLE_COLUMN_IDS,
  onCustomizeColumns,
  columnEditMode = false,
  hiddenColumns = [],
  onToggleColumnEditMode,
  onReorderColumns,
  onToggleColumnVisibility,
  className,
}: CandidateTableProps) {
  const t = useTranslations("candidates.table");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const totalItems = candidates.length;
  const start = (page - 1) * pageSize;
  const paginatedCandidates = candidates.slice(start, start + pageSize);

  const handleDragEnd = ({ active, over }: DragEndEvent): void => {
    if (!over || !onReorderColumns) return;
    if (!isCandidateTableColumnId(active.id) || !isCandidateTableColumnId(over.id)) return;
    if (active.id === over.id) return;
    onReorderColumns(active.id, over.id);
  };

  const toolbarVisible = Boolean(
    onCustomizeColumns || onToggleColumnEditMode || hiddenColumns.length > 0
  );

  const restoreMenu = useMemo(() => {
    if (!columnEditMode || hiddenColumns.length === 0 || !onToggleColumnVisibility) return null;

    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="sm" className="h-7 rounded-lg px-2 text-xs" />
          }
        >
          <PlusIcon className="size-3.5" aria-hidden />
          {t("restoreColumn")}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t("hiddenColumns")}</DropdownMenuLabel>
            {hiddenColumns.map((columnId) => (
              <DropdownMenuItem key={columnId} onClick={() => onToggleColumnVisibility(columnId)}>
                <PlusIcon className="size-3.5" aria-hidden />
                {t(CANDIDATE_TABLE_COLUMN_LABEL_KEYS[columnId])}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }, [columnEditMode, hiddenColumns, onToggleColumnVisibility, t]);

  if (totalItems === 0) {
    return (
      <CandidatesEmptyState
        className={className}
        onClearFilters={onClearFilters}
        onAddCandidate={onAddCandidate}
      />
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      <DataTable className="overflow-hidden">
        {toolbarVisible && (
          <div className="flex items-center justify-end gap-2 border-b border-border px-3 py-2">
            {restoreMenu}
            {onToggleColumnEditMode ? (
              <Button
                variant={columnEditMode ? "secondary" : "outline"}
                size="sm"
                className="h-7 rounded-lg px-2 text-xs"
                onClick={onToggleColumnEditMode}
              >
                {columnEditMode ? <CheckIcon className="size-3.5" aria-hidden /> : <Settings2Icon className="size-3.5" aria-hidden />}
                {columnEditMode ? t("doneEditing") : t("editColumns")}
              </Button>
            ) : onCustomizeColumns ? (
              <Button
                variant="outline"
                size="sm"
                className="h-7 rounded-lg px-2 text-xs"
                onClick={onCustomizeColumns}
              >
                <Settings2Icon className="size-3.5" aria-hidden />
                {t("customize")}
              </Button>
            ) : null}
          </div>
        )}
        <div className="max-h-[calc(100vh-22rem)] overflow-auto">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <Table>
              <DataTableHeader className="sticky top-0 z-10 bg-card/95 shadow-sm backdrop-blur-md">
                <tr className="border-b border-border">
                  <DataTableHead className="w-12" />
                  <SortableContext
                    items={[...visibleColumns]}
                    strategy={horizontalListSortingStrategy}
                  >
                    {visibleColumns.map((columnId) => (
                      <SortableColumnHead
                        key={columnId}
                        columnId={columnId}
                        label={t(CANDIDATE_TABLE_COLUMN_LABEL_KEYS[columnId])}
                        isEditing={columnEditMode}
                        onHide={onToggleColumnVisibility}
                      />
                    ))}
                  </SortableContext>
                  <DataTableHead className="min-w-[80px] text-right">{t("actions")}</DataTableHead>
                </tr>
              </DataTableHeader>
              <TableBody>
                {paginatedCandidates.map((candidate) => (
                  <CandidateRow
                    key={candidate.id}
                    candidate={candidate}
                    isSelected={selectedId === candidate.id}
                    onSelect={onSelect}
                    visibleColumns={visibleColumns}
                  />
                ))}
              </TableBody>
            </Table>
          </DndContext>
        </div>
      </DataTable>

      <CandidatePagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={onPageChange}
      />
    </div>
  );
}

export { CandidateTable };
