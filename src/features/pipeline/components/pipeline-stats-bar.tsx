"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2Icon, ClockIcon, FileTextIcon, UsersIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { PipelineStats } from "@/features/pipeline/types/pipeline.types";
import { cn } from "@/lib/utils";

interface PipelineStatsBarProps {
  stats: PipelineStats;
  className?: string;
}

const statItems = [
  { key: "total" as const, icon: UsersIcon, className: "text-foreground" },
  { key: "inProgress" as const, icon: ClockIcon, className: "text-info" },
  { key: "offers" as const, icon: FileTextIcon, className: "text-primary" },
  { key: "hired" as const, icon: CheckCircle2Icon, className: "text-success" },
];

function PipelineStatsBar({ stats, className }: PipelineStatsBarProps) {
  const t = useTranslations("pipeline.stats");
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>
      {statItems.map((item, index) => {
        const Icon = item.icon;
        const value = stats[item.key];

        return (
          <motion.div
            key={item.key}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.2 }}
            className="rounded-2xl border border-border/80 bg-card/60 px-4 py-3.5 backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t(item.key)}</p>
                <p className={cn("mt-1 text-2xl font-bold tabular-nums", item.className)}>
                  {value}
                </p>
              </div>
              <div className="flex size-9 items-center justify-center rounded-xl bg-muted/40">
                <Icon className={cn("size-4", item.className)} aria-hidden />
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export { PipelineStatsBar };
