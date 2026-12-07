"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { DashboardStat } from "@/features/dashboard/types/dashboard.types";
import { cn } from "@/lib/utils";

interface DashboardStatCardProps {
  stat: DashboardStat;
}

function DashboardStatCard({ stat }: DashboardStatCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const Icon = stat.icon;

  const card = (
    <Card
      className={cn(
        "h-full border-border/80 bg-card/80 transition-colors duration-200",
        stat.href && "cursor-pointer hover:border-border hover:bg-card hover:shadow-sm"
      )}
    >
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl",
              stat.accentClass
            )}
          >
            <Icon className="size-[18px]" aria-hidden />
          </div>
          <div
            className={cn(
              "inline-flex items-center gap-1 text-xs font-medium",
              stat.trend.direction === "up" && "text-success",
              stat.trend.direction === "down" && "text-destructive",
              stat.trend.direction === "neutral" && "text-muted-foreground"
            )}
          >
            {stat.trend.direction === "up" && (
              <TrendingUpIcon className="size-3" aria-hidden />
            )}
            {stat.trend.direction === "down" && (
              <TrendingDownIcon className="size-3" aria-hidden />
            )}
            {stat.trend.value}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
          <p className="text-3xl font-bold tracking-tight text-foreground">
            {stat.value.toLocaleString()}
          </p>
          <p className="text-xs font-normal text-muted-foreground">{stat.description}</p>
        </div>
      </CardContent>
    </Card>
  );

  if (!stat.href) {
    return (
      <motion.div
        whileHover={prefersReducedMotion ? undefined : { scale: 1.015, y: -2 }}
        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      >
        {card}
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={prefersReducedMotion ? undefined : { scale: 1.015, y: -2 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
    >
      <Link href={stat.href} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {card}
      </Link>
    </motion.div>
  );
}

export { DashboardStatCard };
