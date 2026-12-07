"use client";

import { motion, useReducedMotion } from "framer-motion";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import type { TeamPerformanceMetric } from "@/features/dashboard/types/dashboard.types";
import { staggerContainer, staggerItem } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

interface TeamPerformanceGridProps {
  metrics: TeamPerformanceMetric[];
}

function TeamPerformanceGrid({ metrics }: TeamPerformanceGridProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      variants={staggerContainer}
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
    >
      {metrics.map((metric) => (
        <motion.div
          key={metric.id}
          variants={staggerItem}
          className="rounded-xl border border-border/60 bg-card/40 p-4"
        >
          <p className="text-xs font-medium text-muted-foreground">{metric.label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            {metric.value}
          </p>
          <div
            className={cn(
              "mt-2 inline-flex items-center gap-1 text-xs font-medium",
              metric.direction === "up" && "text-success",
              metric.direction === "down" && "text-destructive",
              metric.direction === "neutral" && "text-muted-foreground"
            )}
          >
            {metric.direction === "up" ? (
              <TrendingUpIcon className="size-3" aria-hidden />
            ) : metric.direction === "down" ? (
              <TrendingDownIcon className="size-3" aria-hidden />
            ) : null}
            {metric.change}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}

export { TeamPerformanceGrid };
