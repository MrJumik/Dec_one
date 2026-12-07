import { EXPORT_DESTINATION_CATALOG } from "@/features/data-center/constants/export-destinations";
import { IMPORT_SOURCE_CATALOG } from "@/features/data-center/constants/import-sources";
import { useDataCenterStore } from "@/features/data-center/stores/data-center.store";
import type {
  DataCenterLogEntry,
  ExportDestinationViewModel,
  ImportSourceViewModel,
  SyncOverviewMetrics,
} from "@/features/data-center/types/data-center.types";

export function getImportSourceViewModels(
  records = useDataCenterStore.getState().importSources
): ImportSourceViewModel[] {
  return IMPORT_SOURCE_CATALOG.map((catalogItem) => {
    const record = records.find((item) => item.id === catalogItem.id);

    return {
      ...catalogItem,
      status: record?.status ?? "disconnected",
      lastImportAt: record?.lastImportAt ?? null,
      importedRecords: record?.importedRecords ?? 0,
      errors: record?.errors ?? 0,
    };
  });
}

export function getExportDestinationViewModels(
  records = useDataCenterStore.getState().exportDestinations
): ExportDestinationViewModel[] {
  return EXPORT_DESTINATION_CATALOG.map((catalogItem) => {
    const record = records.find((item) => item.id === catalogItem.id);

    return {
      ...catalogItem,
      status: record?.status ?? "disconnected",
      lastExportAt: record?.lastExportAt ?? null,
      exportedRecords: record?.exportedRecords ?? 0,
    };
  });
}

export function getSyncOverviewMetrics(
  metrics = useDataCenterStore.getState().syncOverview
): SyncOverviewMetrics {
  return metrics;
}

export function getDataCenterLogs(
  logs = useDataCenterStore.getState().logs
): DataCenterLogEntry[] {
  return [...logs].sort(
    (left, right) => new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime()
  );
}
