"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRightIcon, PlugIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { IntegrationCard } from "@/features/integrations/components/integration-card";
import { useIntegrationsList } from "@/features/integrations/hooks/use-integrations";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";

function IntegrationsPage() {
  const t = useTranslations("integrations");
  const prefersReducedMotion = useReducedMotion();
  const integrations = useIntegrationsList();

  const connectedCount = integrations.filter((item) => item.status === "connected").length;

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/60 px-4 py-2.5 text-sm">
          <PlugIcon className="size-4 text-primary" aria-hidden />
          <span className="text-muted-foreground">{t("connectedSummary")}</span>
          <span className="font-semibold text-foreground">
            {connectedCount}/{integrations.length}
          </span>
        </div>
      </div>

      <Link
        href={ROUTES.SETTINGS_BRIDGE_KEYS}
        className="flex items-center justify-between rounded-xl border border-border/80 bg-card/60 px-4 py-4 transition-colors hover:border-border hover:bg-card"
      >
        <div>
          <p className="text-sm font-medium text-foreground">{t("bridge.title")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("bridge.description")}</p>
        </div>
        <span className="flex items-center gap-1 text-sm font-medium text-primary">
          {t("bridge.action")}
          <ChevronRightIcon className="size-4" />
        </span>
      </Link>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {integrations.map((integration) => (
          <IntegrationCard key={integration.id} integration={integration} />
        ))}
      </div>
    </motion.div>
  );
}

export { IntegrationsPage };
