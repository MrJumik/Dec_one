"use client";

import { motion, useReducedMotion } from "framer-motion";

import type { HiringProgressVacancy } from "@/features/dashboard/types/dashboard.types";
import { staggerContainer, staggerItem } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

interface HiringProgressListProps {
  vacancies: HiringProgressVacancy[];
}

function HiringProgressList({ vacancies }: HiringProgressListProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      className="space-y-4"
      variants={staggerContainer}
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
    >
      {vacancies.map((vacancy, index) => {
        const remaining = Math.max(vacancy.targetHires - vacancy.currentHires, 0);
        const progressPercent = Math.min(
          100,
          Math.round((vacancy.currentHires / vacancy.targetHires) * 100)
        );

        return (
          <motion.div
            key={vacancy.id}
            variants={staggerItem}
            className="rounded-xl border border-border/60 bg-card/40 px-4 py-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {vacancy.position}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {vacancy.currentHires} / {vacancy.targetHires} hired
                </p>
              </div>
              <span
                className={cn(
                  "rounded-lg px-2 py-1 text-xs font-medium tabular-nums",
                  remaining === 0
                    ? "bg-success/15 text-success"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {remaining} remaining
              </span>
            </div>

            <div
              className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-secondary/80"
              role="progressbar"
              aria-valuenow={vacancy.currentHires}
              aria-valuemin={0}
              aria-valuemax={vacancy.targetHires}
              aria-label={`${vacancy.position}: ${vacancy.currentHires} of ${vacancy.targetHires} hires`}
            >
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={prefersReducedMotion ? { width: `${progressPercent}%` } : { width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1], delay: index * 0.06 }}
              />
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

export { HiringProgressList };
