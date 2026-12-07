"use client";

import { LayoutGridIcon, ListIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { PipelineView } from "@/features/pipeline/types/pipeline.types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ViewSwitcherProps {
  view: PipelineView;
  onViewChange: (view: PipelineView) => void;
  className?: string;
}

function ViewSwitcher({ view, onViewChange, className }: ViewSwitcherProps) {
  const t = useTranslations("pipeline.views");

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-xl border border-border/80 bg-card/60 p-1",
        className
      )}
    >
      <Button
        type="button"
        variant={view === "board" ? "secondary" : "ghost"}
        size="sm"
        className="rounded-lg gap-1.5"
        onClick={() => onViewChange("board")}
      >
        <LayoutGridIcon className="size-4" aria-hidden />
        {t("board")}
      </Button>
      <Button
        type="button"
        variant={view === "list" ? "secondary" : "ghost"}
        size="sm"
        className="rounded-lg gap-1.5"
        onClick={() => onViewChange("list")}
      >
        <ListIcon className="size-4" aria-hidden />
        {t("list")}
      </Button>
    </div>
  );
}

export { ViewSwitcher };
