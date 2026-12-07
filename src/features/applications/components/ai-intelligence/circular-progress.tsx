"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";

interface CircularProgressProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  trackClassName?: string;
  indicatorClassName?: string;
  label?: React.ReactNode;
}

function CircularProgress({
  value,
  size = 120,
  strokeWidth = 10,
  className,
  trackClassName,
  indicatorClassName,
  label,
}: CircularProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const [animatedValue, setAnimatedValue] = useState(prefersReducedMotion ? value : 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, value));
  const offset = circumference - (animatedValue / 100) * circumference;

  useEffect(() => {
    if (prefersReducedMotion) {
      setAnimatedValue(clamped);
      return;
    }

    const timeout = window.setTimeout(() => setAnimatedValue(clamped), 120);
    return () => window.clearTimeout(timeout);
  }, [clamped, prefersReducedMotion]);

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className={cn("stroke-muted/40", trackClassName)}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={cn("stroke-primary", indicatorClassName)}
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.9, ease: [0.4, 0, 0.2, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {label ?? (
          <span className="text-2xl font-bold tabular-nums text-foreground">
            {Math.round(animatedValue)}%
          </span>
        )}
      </div>
    </div>
  );
}

export { CircularProgress };
