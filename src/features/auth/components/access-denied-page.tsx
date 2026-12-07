"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeftIcon, LockKeyholeIcon, ShieldAlertIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { useRole } from "@/features/auth/context/role-context";
import { getDefaultRouteForRole } from "@/features/auth/utils/home-route";
import { ROUTES } from "@/lib/constants/routes";
import { fadeInScale } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

interface AccessDeniedPageProps {
  title?: string;
  description?: string;
  requiredLabel?: string;
}

function AccessDeniedPage({
  title,
  description,
  requiredLabel,
}: AccessDeniedPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("auth.accessDenied");
  const { role } = useRole();
  const homeHref = getDefaultRouteForRole(role);

  const resolvedTitle = title ?? t("title");
  const resolvedDescription = description ?? t("description");

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-16">
      <motion.div
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.08] bg-card/80 p-10 text-center shadow-2xl backdrop-blur-sm"
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        variants={fadeInScale}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-primary/15 to-transparent"
          aria-hidden
        />

        <div className="relative mx-auto mb-6 flex size-20 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
          <ShieldAlertIcon className="size-10 text-primary" aria-hidden />
          <LockKeyholeIcon
            className="absolute -bottom-1 -right-1 size-5 rounded-full bg-card p-0.5 text-muted-foreground"
            aria-hidden
          />
        </div>

        <div className="relative space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
            {t("badge")}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">{resolvedTitle}</h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
            {resolvedDescription}
          </p>
          {requiredLabel ? (
            <p className="text-xs font-medium text-muted-foreground/80">
              {t("requiredAccess")}{" "}
              <span className="text-foreground">{requiredLabel}</span>
            </p>
          ) : null}
        </div>

        <div className="relative mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href={homeHref}
            className={cn(buttonVariants({ variant: "default" }), "gap-2")}
          >
            <ArrowLeftIcon className="size-4" aria-hidden />
            {t("backToDashboard")}
          </Link>
          <Link href={ROUTES.SETTINGS} className={buttonVariants({ variant: "outline" })}>
            {t("accountSettings")}
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

export { AccessDeniedPage };
