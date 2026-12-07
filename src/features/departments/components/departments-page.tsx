"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Building2Icon, ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { Department } from "@/features/positions/types/position.types";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";

function DepartmentsPage() {
  const t = useTranslations("departments");
  const prefersReducedMotion = useReducedMotion();
  const departments = usePositionsMetaStore((state) => state.departments);

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {departments.map((department: Department) => (
          <Link
            key={department.id}
            href={ROUTES.DEPARTMENT(department.id)}
            className="group rounded-2xl border border-border/80 bg-card/60 p-5 transition-colors hover:border-border hover:bg-card"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <Building2Icon className="size-5" aria-hidden />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{department.name}</p>
                  {department.description ? (
                    <p className="mt-1 text-sm text-muted-foreground">{department.description}</p>
                  ) : null}
                </div>
              </div>
              <ChevronRightIcon
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </div>
          </Link>
        ))}
      </div>
    </motion.div>
  );
}

export { DepartmentsPage };
