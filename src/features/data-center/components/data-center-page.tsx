"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DatabaseIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExportsTab } from "@/features/data-center/components/exports-tab";
import { ImportsTab } from "@/features/data-center/components/imports-tab";
import { LogsTab } from "@/features/data-center/components/logs-tab";
import { SynchronizationTab } from "@/features/data-center/components/synchronization-tab";
import { useDataCenter } from "@/features/data-center/hooks/use-data-center";
import type { DataCenterTab } from "@/features/data-center/types/data-center.types";
import { fadeIn } from "@/lib/motion/presets";

function DataCenterPage() {
  const t = useTranslations("dataCenter");
  const prefersReducedMotion = useReducedMotion();
  const { connectedImports, totalImports } = useDataCenter();
  const [activeTab, setActiveTab] = useState<DataCenterTab>("imports");

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <DatabaseIcon className="size-6" aria-hidden />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h1>
            <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/60 px-4 py-2.5 text-sm">
          <DatabaseIcon className="size-4 text-primary" aria-hidden />
          <span className="text-muted-foreground">{t("connectedSummary")}</span>
          <span className="font-semibold text-foreground">
            {connectedImports}/{totalImports}
          </span>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as DataCenterTab)}
        className="space-y-6"
      >
        <TabsList className="h-10 w-full justify-start overflow-x-auto bg-muted/60 p-1 sm:w-auto">
          <TabsTrigger value="imports" className="rounded-md px-4">
            {t("tabs.imports")}
          </TabsTrigger>
          <TabsTrigger value="exports" className="rounded-md px-4">
            {t("tabs.exports")}
          </TabsTrigger>
          <TabsTrigger value="synchronization" className="rounded-md px-4">
            {t("tabs.synchronization")}
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-md px-4">
            {t("tabs.logs")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="imports" className="mt-0">
          <ImportsTab />
        </TabsContent>

        <TabsContent value="exports" className="mt-0">
          <ExportsTab />
        </TabsContent>

        <TabsContent value="synchronization" className="mt-0">
          <SynchronizationTab />
        </TabsContent>

        <TabsContent value="logs" className="mt-0">
          <LogsTab />
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}

export { DataCenterPage };
