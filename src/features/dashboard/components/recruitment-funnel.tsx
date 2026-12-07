"use client";

import { motion, useReducedMotion } from "framer-motion";

import type { FunnelStage } from "@/features/dashboard/types/dashboard.types";
import { staggerContainer, staggerItem } from "@/lib/motion/presets";

interface RecruitmentFunnelProps {
  stages: FunnelStage[];
}

function RecruitmentFunnel({ stages }: RecruitmentFunnelProps) {
  const prefersReducedMotion = useReducedMotion();
  const maxCount = stages[0]?.count ?? 1;

  return (
    <motion.div
      className="space-y-4"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={staggerContainer}
    >
      {stages.map((stage, index) => {
        const fillPercent = Math.max(4, Math.round((stage.count / maxCount) * 100));

        return (
          <motion.div key={stage.id} variants={staggerItem} className="space-y-2">
            <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_3rem] items-center gap-x-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: stage.color }}
                  aria-hidden
                />
                <span className="truncate text-sm font-medium text-foreground">
                  {stage.label}
                </span>
              </div>
              <span className="text-right text-sm font-semibold tabular-nums text-foreground">
                {stage.count.toLocaleString()}
              </span>
              <span className="text-right text-xs font-normal tabular-nums text-muted-foreground">
                {stage.percentage}%
              </span>
            </div>

            <div
              className="relative h-2.5 w-full overflow-hidden rounded-full bg-secondary/80"
              role="progressbar"
              aria-valuenow={stage.count}
              aria-valuemin={0}
              aria-valuemax={maxCount}
              aria-label={`${stage.label}: ${stage.count} candidates`}
            >
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: stage.color }}
                initial={prefersReducedMotion ? { width: `${fillPercent}%` } : { width: 0 }}
                animate={{ width: `${fillPercent}%` }}
                transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1], delay: index * 0.08 }}
              />
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

export { RecruitmentFunnel };
