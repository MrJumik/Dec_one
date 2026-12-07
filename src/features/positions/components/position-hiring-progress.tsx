"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { Progress } from "@/components/ui/progress";
import type { Position } from "@/features/positions/types/position.types";
import {
  getPositionProgress,
  getPositionRemaining,
} from "@/features/positions/utils/position-helpers";
import { cn } from "@/lib/utils";

interface PositionHiringProgressProps {
  position: Position;
  className?: string;
}

function PositionHiringProgress({ position, className }: PositionHiringProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("positions.hiringProgress");
  const remaining = getPositionRemaining(position);
  const progress = getPositionProgress(position);

  return (
    <div className={cn("space-y-6", className)}>
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: t("goal"), value: position.hiringGoal, className: "text-foreground" },
          { label: t("hired"), value: position.currentHired, className: "text-success" },
          { label: t("remaining"), value: remaining, className: "text-primary" },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06, duration: 0.2 }}
            className="rounded-xl border border-border/60 bg-muted/20 px-4 py-5 text-center"
          >
            <p className={cn("text-2xl font-bold tabular-nums", stat.className)}>
              {stat.value}
            </p>
            <p className="mt-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">{t("progress")}</span>
          <span className="text-sm font-bold tabular-nums text-foreground">{progress}%</span>
        </div>
        <Progress value={progress} max={100} className="h-2.5" />
      </div>
    </div>
  );
}

export { PositionHiringProgress };
