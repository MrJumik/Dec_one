"use client";

import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

import { Button } from "@/components/ui/button";
import type { AdminSummaryMetric } from "@/features/dashboard/types/dashboard.types";
import { staggerContainer, staggerItem } from "@/lib/motion/presets";

interface AdminSummaryGridProps {
  metrics: AdminSummaryMetric[];
}

function AdminSummaryGrid({ metrics }: AdminSummaryGridProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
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
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">{metric.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                {metric.value.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{metric.description}</p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              className="shrink-0 rounded-lg"
              render={<Link href={metric.href} aria-label={`Open ${metric.label}`} />}
            >
              <ArrowRightIcon className="size-4" aria-hidden />
            </Button>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}

export { AdminSummaryGrid };
