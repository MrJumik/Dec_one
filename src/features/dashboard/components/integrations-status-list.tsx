"use client";

import { AlertTriangleIcon, CheckCircle2Icon, XCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { IntegrationStatusItem } from "@/features/dashboard/types/dashboard.types";
import { cn } from "@/lib/utils";

const statusConfig = {
  connected: {
    icon: CheckCircle2Icon,
    className: "text-success",
    badgeClass: "bg-success/15 text-success",
  },
  warning: {
    icon: AlertTriangleIcon,
    className: "text-warning",
    badgeClass: "bg-warning/15 text-warning",
  },
  disconnected: {
    icon: XCircleIcon,
    className: "text-destructive",
    badgeClass: "bg-destructive/15 text-destructive",
  },
} as const;

interface IntegrationsStatusListProps {
  integrations: IntegrationStatusItem[];
}

function IntegrationsStatusList({ integrations }: IntegrationsStatusListProps) {
  const t = useTranslations("dashboard.integrationStatus");

  return (
    <ul className="space-y-2">
      {integrations.map((integration) => {
        const config = statusConfig[integration.status];
        const Icon = config.icon;

        return (
          <li
            key={integration.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Icon className={cn("size-4 shrink-0", config.className)} aria-hidden />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{integration.name}</p>
                <p className="text-xs text-muted-foreground">
                  {t("lastSync", { time: integration.lastSync })}
                </p>
              </div>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-lg px-2 py-1 text-xs font-medium",
                config.badgeClass
              )}
            >
              {t(integration.status)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export { IntegrationsStatusList };
