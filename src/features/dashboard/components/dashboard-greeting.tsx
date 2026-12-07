"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { useAuth } from "@/features/auth/context/authentication-context";
import { useRole } from "@/features/auth/context/role-context";
import { ROLE_LABELS } from "@/features/auth/constants/roles-permissions";
import { useClientDateLabel } from "@/hooks/use-client-date-label";
import { fadeIn } from "@/lib/motion/presets";

function DashboardGreeting() {
  const t = useTranslations("dashboard.greeting");
  const prefersReducedMotion = useReducedMotion();
  const { user } = useAuth();
  const { role } = useRole();
  const { label: today, isoDate } = useClientDateLabel("EEEE, MMMM d, yyyy");
  const firstName = user?.fullName?.split(" ")[0] ?? t("fallbackName");
  const roleLabel = role ? ROLE_LABELS[role] : "";

  return (
    <motion.div
      className="rounded-2xl border border-border/80 bg-gradient-to-br from-card/90 via-card/70 to-primary/5 p-6 backdrop-blur-sm"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            {isoDate ? <time dateTime={isoDate}>{today}</time> : today}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {t("welcome", { name: firstName })}
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {role ? t(`subtitle.${role}`, { role: roleLabel }) : t("subtitle.default")}
          </p>
        </div>
        {role ? (
          <div className="inline-flex items-center rounded-xl border border-border/80 bg-background/60 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            {t("roleBadge", { role: roleLabel })}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}

export { DashboardGreeting };
