"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeftIcon, UserCircleIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { findSearchResult } from "@/features/global-search/utils/search-lookup";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";

interface RecruiterPlaceholderPageProps {
  recruiterId: string;
}

function RecruiterPlaceholderPage({ recruiterId }: RecruiterPlaceholderPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const recruiter = findSearchResult("users", recruiterId);

  return (
    <motion.div
      className="mx-auto max-w-2xl space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <Button variant="ghost" size="sm" className="rounded-xl" render={<Link href={ROUTES.CANDIDATES} />}>
        <ArrowLeftIcon className="size-4" aria-hidden />
        Back to Candidates
      </Button>

      <div className="rounded-2xl border border-border/80 bg-card/60 p-6 md:p-8">
        <div className="flex items-start gap-4">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-[#a855f7]/15 text-[#a855f7]">
            <UserCircleIcon className="size-7" aria-hidden />
          </div>
          <div className="space-y-2">
            <Badge variant="purple" size="sm">
              Recruiter
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {recruiter?.title ?? "Recruiter Profile"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {recruiter?.subtitle ?? "Recruiter workspace coming soon."}
            </p>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
          This recruiter profile page is a placeholder for future team analytics, assigned
          candidates, and performance metrics. Global Search navigation is wired and ready for
          the full module.
        </p>
      </div>
    </motion.div>
  );
}

export { RecruiterPlaceholderPage };
