"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CandidatePaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function CandidatePagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  className,
}: CandidatePaginationProps) {
  const t = useTranslations("common.pagination");
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border/80 bg-card/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <p className="text-sm font-normal text-muted-foreground">
        {t("candidatesDisplaying", { start, end, total: totalItems })}
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label={t("previousPage")}
        >
          <ChevronLeftIcon className="size-4" aria-hidden />
          {t("previous")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label={t("nextPage")}
        >
          {t("next")}
          <ChevronRightIcon className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

export { CandidatePagination };
