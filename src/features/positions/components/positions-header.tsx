"use client";

import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

interface PositionsHeaderProps {
  onNewPosition?: () => void;
}

function PositionsHeader({ onNewPosition }: PositionsHeaderProps) {
  const t = useTranslations("positions");

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
        <p className="text-sm font-normal text-muted-foreground">{t("subtitle")}</p>
      </div>

      {onNewPosition && (
        <Button size="sm" className="rounded-xl" onClick={onNewPosition}>
          <PlusIcon className="size-4" aria-hidden />
          {t("newPosition")}
        </Button>
      )}
    </div>
  );
}

export { PositionsHeader };
