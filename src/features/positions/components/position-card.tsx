"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarIcon, UsersIcon } from "lucide-react";

import { PositionPriorityBadge } from "@/features/positions/components/position-priority-badge";
import { PositionStatusBadge } from "@/features/positions/components/position-status-badge";
import type { Position } from "@/features/positions/types/position.types";
import {
  formatPositionDeadline,
  formatSalaryRange,
  getPositionProgress,
} from "@/features/positions/utils/position-helpers";
import { ROUTES } from "@/lib/constants/routes";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PositionCardProps {
  position: Position;
  candidateCount: number;
  index?: number;
}

function PositionCard({ position, candidateCount, index = 0 }: PositionCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const progress = getPositionProgress(position);

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
    >
      <Link href={ROUTES.POSITION(position.id)} className="block h-full">
        <Card
          interactive
          className="group h-full border-border/80 bg-card/60 transition-all duration-200 hover:border-border hover:bg-card/90 hover:shadow-lg"
        >
          <CardContent className="flex h-full flex-col gap-5 p-5">
            {/* Top — name, status, priority */}
            <div className="space-y-3">
              <h3 className="text-base font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
                {position.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <PositionStatusBadge status={position.status} size="sm" />
                <PositionPriorityBadge priority={position.priority} size="sm" />
              </div>
            </div>

            {/* Middle — progress */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-muted-foreground">
                  <span className="font-semibold text-success">{position.currentHired}</span>
                  {" / "}
                  <span className="font-semibold text-foreground">{position.hiringGoal}</span>
                  {" hired"}
                </span>
                <span className="text-xs font-semibold tabular-nums text-foreground">
                  {progress}%
                </span>
              </div>
              <Progress value={progress} max={100} className="h-2" />
            </div>

            {/* Bottom — meta */}
            <div className="mt-auto space-y-3 border-t border-border/60 pt-4">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-foreground">
                  {formatSalaryRange(position)}
                </p>
                <p className="text-xs text-muted-foreground">{position.department}</p>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarIcon className="size-3.5 shrink-0" aria-hidden />
                  {formatPositionDeadline(position.deadline)}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs",
                    candidateCount > 0 ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  <UsersIcon className="size-3.5 shrink-0" aria-hidden />
                  {candidateCount}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}

export { PositionCard };
