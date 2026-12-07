"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeftIcon, Building2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { findSearchResult } from "@/features/global-search/utils/search-lookup";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";

interface DepartmentPlaceholderPageProps {
  departmentId: string;
}

function DepartmentPlaceholderPage({ departmentId }: DepartmentPlaceholderPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const department = findSearchResult("departments", departmentId);

  return (
    <motion.div
      className="mx-auto max-w-2xl space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <Button variant="ghost" size="sm" className="rounded-xl" render={<Link href={ROUTES.POSITIONS} />}>
        <ArrowLeftIcon className="size-4" aria-hidden />
        Back to Positions
      </Button>

      <div className="rounded-2xl border border-border/80 bg-card/60 p-6 md:p-8">
        <div className="flex items-start gap-4">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <Building2Icon className="size-7" aria-hidden />
          </div>
          <div className="space-y-2">
            <Badge variant="secondary" size="sm">
              Department
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {department?.title ?? "Department"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {department?.subtitle ?? "Department overview coming soon."}
            </p>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
          This department page is a placeholder for hiring pipelines, open roles, and team
          capacity planning. Global Search routes here until the full org module ships.
        </p>
      </div>
    </motion.div>
  );
}

export { DepartmentPlaceholderPage };
