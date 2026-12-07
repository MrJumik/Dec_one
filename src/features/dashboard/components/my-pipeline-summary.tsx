"use client";

import { motion, useReducedMotion } from "framer-motion";

import type { PipelineStageSummary } from "@/features/dashboard/types/dashboard.types";
import { staggerContainer, staggerItem } from "@/lib/motion/presets";

interface MyPipelineSummaryProps {
  stages: PipelineStageSummary[];
}

function MyPipelineSummary({ stages }: MyPipelineSummaryProps) {
  const prefersReducedMotion = useReducedMotion();
  const maxCount = Math.max(...stages.map((stage) => stage.count), 1);

  return (
    <motion.div
      className="space-y-3"
      variants={staggerContainer}
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
    >
      {stages.map((stage, index) => {
        const fillPercent = Math.max(8, Math.round((stage.count / maxCount) * 100));

        return (
          <motion.div key={stage.id} variants={staggerItem} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: stage.color }}
                  aria-hidden
                />
                <span className="truncate font-medium text-foreground">{stage.label}</span>
              </div>
              <span className="shrink-0 font-semibold tabular-nums text-foreground">
                {stage.count}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary/80">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: stage.color }}
                initial={prefersReducedMotion ? { width: `${fillPercent}%` } : { width: 0 }}
                animate={{ width: `${fillPercent}%` }}
                transition={{ duration: 0.5, delay: index * 0.05 }}
              />
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

export { MyPipelineSummary };
