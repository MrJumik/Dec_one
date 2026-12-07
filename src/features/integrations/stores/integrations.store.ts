import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  INITIAL_INTEGRATION_RECORDS,
  INITIAL_SYNC_LOG,
} from "@/features/integrations/constants/integration-catalog";
import type {
  IntegrationId,
  IntegrationRecord,
  IntegrationSettings,
  IntegrationSyncLogEntry,
  IntegrationSyncType,
} from "@/features/integrations/types/integration.types";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface IntegrationsStore {
  records: IntegrationRecord[];
  syncLog: IntegrationSyncLogEntry[];
  getRecord: (id: IntegrationId) => IntegrationRecord | undefined;
  connect: (id: IntegrationId) => void;
  disconnect: (id: IntegrationId) => void;
  setSyncType: (id: IntegrationId, syncType: IntegrationSyncType) => void;
  updateSettings: (id: IntegrationId, settings: Partial<IntegrationSettings>) => void;
  markSynced: (
    id: IntegrationId,
    message: string,
    failed?: boolean,
    metrics?: { imported: number; duplicates: number; errors: number }
  ) => void;
}

export const useIntegrationsStore = create<IntegrationsStore>()(
  persist(
    (set, get) => ({
      records: INITIAL_INTEGRATION_RECORDS,
      syncLog: INITIAL_SYNC_LOG,

      getRecord: (id) => get().records.find((record) => record.id === id),

      connect: (id) => {
        set((state) => ({
          records: state.records.map((record) =>
            record.id === id
              ? {
                  ...record,
                  status: "connected" as const,
                  lastSyncAt: record.lastSyncAt ?? new Date().toISOString(),
                }
              : record
          ),
        }));
      },

      disconnect: (id) => {
        set((state) => ({
          records: state.records.map((record) =>
            record.id === id ? { ...record, status: "disconnected" as const } : record
          ),
        }));
      },

      setSyncType: (id, syncType) => {
        set((state) => ({
          records: state.records.map((record) =>
            record.id === id ? { ...record, syncType } : record
          ),
        }));
      },

      updateSettings: (id, settings) => {
        set((state) => ({
          records: state.records.map((record) =>
            record.id === id
              ? { ...record, settings: { ...record.settings, ...settings } }
              : record
          ),
        }));
      },

      markSynced: (id, message, failed = false, metrics) => {
        const timestamp = new Date().toISOString();
        const entry: IntegrationSyncLogEntry = {
          id: `log-${timestamp}`,
          integrationId: id,
          timestamp,
          status: failed ? "failed" : "success",
          message,
          ...(metrics ?? {}),
        };

        set((state) => ({
          records: state.records.map((record) =>
            record.id === id ? { ...record, lastSyncAt: timestamp } : record
          ),
          syncLog: [entry, ...state.syncLog].slice(0, 50),
        }));
      },
    }),
    {
      name: STORAGE_KEYS.INTEGRATIONS,
      storage: clientPersistStorage,
      partialize: (state) => ({
        records: state.records,
        syncLog: state.syncLog,
      }),
    }
  )
);
