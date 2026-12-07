"use client";

import Link from "next/link";
import {
  BriefcaseIcon,
  CalendarPlusIcon,
  ListTodoIcon,
  UserPlusIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { usePermission } from "@/features/auth/context/permission-context";
import { staggerContainer, staggerItem } from "@/lib/motion/presets";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

const QUICK_ACTIONS = [
  {
    id: "new-candidate",
    labelKey: "newCandidate",
    href: ROUTES.CANDIDATES,
    icon: UserPlusIcon,
    accentClass: "bg-info/15 text-info",
    permission: null,
  },
  {
    id: "create-task",
    labelKey: "createTask",
    href: ROUTES.TASKS,
    icon: ListTodoIcon,
    accentClass: "bg-warning/15 text-warning",
    permission: null,
  },
  {
    id: "schedule-interview",
    labelKey: "scheduleInterview",
    href: ROUTES.CANDIDATES,
    icon: CalendarPlusIcon,
    accentClass: "bg-[#a855f7]/15 text-[#a855f7]",
    permission: null,
  },
  {
    id: "create-vacancy",
    labelKey: "createVacancy",
    href: ROUTES.POSITIONS,
    icon: BriefcaseIcon,
    accentClass: "bg-primary/15 text-primary",
    permission: "create_positions" as const,
  },
] as const;

function DashboardQuickActions() {
  const t = useTranslations("dashboard.quickActions");
  const prefersReducedMotion = useReducedMotion();
  const canCreateVacancy = usePermission("create_positions");

  const actions = QUICK_ACTIONS.filter(
    (action) => !action.permission || canCreateVacancy
  );

  return (
    <motion.div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      variants={staggerContainer}
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
    >
      {actions.map((action) => {
        const Icon = action.icon;

        return (
          <motion.div key={action.id} variants={staggerItem}>
            <Button
              variant="outline"
              className={cn(
                "h-auto w-full justify-start gap-3 rounded-2xl border-border/80 bg-card/60 px-4 py-4 text-left hover:bg-card"
              )}
              render={<Link href={action.href} />}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  action.accentClass
                )}
              >
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="text-sm font-semibold text-foreground">
                {t(action.labelKey)}
              </span>
            </Button>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

export { DashboardQuickActions };
