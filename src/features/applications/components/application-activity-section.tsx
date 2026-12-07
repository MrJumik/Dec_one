"use client";

import { format } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2Icon, RefreshCwIcon, UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { ApplicationActivityEvent } from "@/features/applications/types/application.types";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import { cn } from "@/lib/utils";

interface ApplicationActivitySectionProps {
  activity: ApplicationActivityEvent[];
}

const ACTIVITY_ICONS = {
  imported: UploadIcon,
  assigned: CheckCircle2Icon,
  reassigned: RefreshCwIcon,
} as const;

function ApplicationActivitySection({ activity }: ApplicationActivitySectionProps) {
  const t = useTranslations("applications.activity");
  const prefersReducedMotion = useReducedMotion();

  return (
    <ProfileSection title={t("title")} description={t("description")}>
      {activity.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {activity.map((entry, index) => {
            const Icon = ACTIVITY_ICONS[entry.type];

            return (
              <motion.li
                key={entry.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className={cn(
                  "flex items-start gap-4 rounded-xl border border-border/60 bg-muted/20 px-4 py-3",
                  index === 0 && "border-primary/20 bg-primary/5"
                )}
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background/60 text-primary">
                  <Icon className="size-4" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {t(`events.${entry.messageKey}`, entry.messageParams ?? {})}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {format(new Date(entry.timestamp), "PPp")}
                  </p>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}
    </ProfileSection>
  );
}

export { ApplicationActivitySection };
