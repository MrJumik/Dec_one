"use client";

import { motion, useReducedMotion } from "framer-motion";
import { HistoryIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

interface TimelineEmptyStateProps {
  className?: string;
}

function TimelineEmptyState({ className }: TimelineEmptyStateProps) {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("candidates.timeline.empty");

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/10 px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted/50">
        <HistoryIcon className="size-5 text-muted-foreground" aria-hidden />
      </div>
      <p className="text-sm font-medium text-foreground">{t("title")}</p>
      <p className="mt-1 text-xs text-muted-foreground">{t("description")}</p>
    </motion.div>
  );
}

export { TimelineEmptyState };
