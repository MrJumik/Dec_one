"use client";

import { motion, useReducedMotion } from "framer-motion";

import { fadeIn } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

interface ContentContainerProps {
  children: React.ReactNode;
  className?: string;
}

function ContentContainer({ children, className }: ContentContainerProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.main
      id="main-content"
      className={cn("flex-1 overflow-y-auto p-8", className)}
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      {children}
    </motion.main>
  );
}

export { ContentContainer };
