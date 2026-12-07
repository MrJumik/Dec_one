import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  INITIAL_DATA_CENTER_LOGS,
  INITIAL_EXPORT_DESTINATION_RECORDS,
  INITIAL_IMPORT_SOURCE_RECORDS,
  INITIAL_SYNC_OVERVIEW,
} from "@/features/data-center/constants/mock-data";
import type {
  DataCenterLogEntry,
  ExportDestinationRecord,
  ImportSourceRecord,
  SyncOverviewMetrics,
} from "@/features/data-center/types/data-center.types";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface DataCenterStore {
  importSources: ImportSourceRecord[];
  exportDestinations: ExportDestinationRecord[];
  syncOverview: SyncOverviewMetrics;
  logs: DataCenterLogEntry[];
}

export const useDataCenterStore = create<DataCenterStore>()(
  persist(
    () => ({
      importSources: INITIAL_IMPORT_SOURCE_RECORDS,
      exportDestinations: INITIAL_EXPORT_DESTINATION_RECORDS,
      syncOverview: INITIAL_SYNC_OVERVIEW,
      logs: INITIAL_DATA_CENTER_LOGS,
    }),
    {
      name: STORAGE_KEYS.DATA_CENTER,
      storage: clientPersistStorage,
      partialize: (state) => ({
        importSources: state.importSources,
        exportDestinations: state.exportDestinations,
        syncOverview: state.syncOverview,
        logs: state.logs,
      }),
    }
  )
);
