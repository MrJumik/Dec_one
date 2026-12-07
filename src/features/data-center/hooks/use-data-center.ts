"use client";

import { useMemo } from "react";

import {
  getDataCenterLogs,
  getExportDestinationViewModels,
  getImportSourceViewModels,
  getSyncOverviewMetrics,
} from "@/features/data-center/services/data-center.service";
import { useDataCenterStore } from "@/features/data-center/stores/data-center.store";

function useDataCenter() {
  const importSources = useDataCenterStore((state) => state.importSources);
  const exportDestinations = useDataCenterStore((state) => state.exportDestinations);
  const syncOverview = useDataCenterStore((state) => state.syncOverview);
  const logs = useDataCenterStore((state) => state.logs);

  const imports = useMemo(() => getImportSourceViewModels(importSources), [importSources]);
  const exports = useMemo(
    () => getExportDestinationViewModels(exportDestinations),
    [exportDestinations]
  );
  const syncMetrics = useMemo(() => getSyncOverviewMetrics(syncOverview), [syncOverview]);
  const activityLogs = useMemo(() => getDataCenterLogs(logs), [logs]);

  const connectedImports = imports.filter((item) => item.status === "connected").length;

  return {
    imports,
    exports,
    syncMetrics,
    activityLogs,
    connectedImports,
    totalImports: imports.length,
  };
}

export { useDataCenter };
