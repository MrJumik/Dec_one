"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CandidatesLoadErrorProps {
  message?: string;
  onRetry: () => void;
  className?: string;
}

function CandidatesLoadError({ message, onRetry, className }: CandidatesLoadErrorProps) {
  const t = useTranslations("candidates.loadError");

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center",
        className
      )}
    >
      <p className="text-lg font-semibold text-foreground">{t("title")}</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {message ?? t("description")}
      </p>
      <Button className="mt-4 rounded-xl" onClick={onRetry}>
        {t("retry")}
      </Button>
    </div>
  );
}

export { CandidatesLoadError };
