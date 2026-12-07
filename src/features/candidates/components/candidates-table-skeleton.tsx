"use client";

import { Skeleton } from "@/components/ui/skeleton";
import {
  DataTable,
  DataTableHead,
  DataTableHeader,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/shared/data-table";
import { cn } from "@/lib/utils";

interface CandidatesTableSkeletonProps {
  rows?: number;
  /** Number of user-configurable columns; pinned avatar and actions add two more. */
  columnCount?: number;
  className?: string;
}

function CandidatesTableSkeleton({
  rows = 8,
  columnCount,
  className,
}: CandidatesTableSkeletonProps) {
  // Keep the legacy ten placeholders when no preference count is supplied.
  const cellCount = columnCount === undefined ? 10 : columnCount + 2;

  return (
    <div className={cn("space-y-4", className)}>
      <DataTable className="overflow-hidden">
        <div className="max-h-[calc(100vh-22rem)] overflow-auto">
          <Table>
            <DataTableHeader className="sticky top-0 z-10 bg-card/95 shadow-sm backdrop-blur-md">
              <tr className="border-b border-border">
                {Array.from({ length: cellCount }).map((_, index) => (
                  <DataTableHead key={index}>
                    <Skeleton className="h-4 w-20" />
                  </DataTableHead>
                ))}
              </tr>
            </DataTableHeader>
            <TableBody>
              {Array.from({ length: rows }).map((_, rowIndex) => (
                <TableRow key={rowIndex} className="border-b border-border">
                  {Array.from({ length: cellCount }).map((__, cellIndex) => (
                    <TableCell key={cellIndex}>
                      <Skeleton className="h-4 w-full max-w-[120px]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </DataTable>
    </div>
  );
}

export { CandidatesTableSkeleton };
