import { INTEGRATION_CATALOG } from "@/features/integrations/constants/integration-catalog";
import { useIntegrationsStore } from "@/features/integrations/stores/integrations.store";
import type {
  IntegrationId,
  IntegrationRecord,
  IntegrationSettings,
  IntegrationSyncType,
  IntegrationViewModel,
} from "@/features/integrations/types/integration.types";

const MOCK_LATENCY_MS = 650;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mergeIntegrationViewModels(records: IntegrationRecord[]): IntegrationViewModel[] {
  return INTEGRATION_CATALOG.map((catalogItem) => {
    const record = records.find((item) => item.id === catalogItem.id);

    return {
      ...catalogItem,
      status: record?.status ?? "disconnected",
      syncType: record?.syncType ?? "manual",
      lastSyncAt: record?.lastSyncAt ?? null,
      settings: record?.settings ?? catalogItem.available
        ? {
            syncEnabled: true,
            notifyOnFailure: true,
            accountLabel: "",
            webhookUrl: "",
            projectKey: "",
            spreadsheetId: "",
            folderId: "",
            worksheetName: "Candidates",
            headerRow: 1,
            autoSync: false,
            syncIntervalMinutes: 60,
            spreadsheetTitle: "",
            connectedSheetName: "",
            sheetRowCount: 0,
          }
        : {
            syncEnabled: false,
            notifyOnFailure: false,
            accountLabel: "",
            webhookUrl: "",
            projectKey: "",
            spreadsheetId: "",
            folderId: "",
            worksheetName: "Candidates",
            headerRow: 1,
            autoSync: false,
            syncIntervalMinutes: 60,
            spreadsheetTitle: "",
            connectedSheetName: "",
            sheetRowCount: 0,
          },
    };
  });
}

export function getIntegrationViewModel(
  id: IntegrationId,
  records = useIntegrationsStore.getState().records
): IntegrationViewModel | undefined {
  return mergeIntegrationViewModels(records).find((integration) => integration.id === id);
}

export function getAllIntegrationViewModels(
  records = useIntegrationsStore.getState().records
): IntegrationViewModel[] {
  return mergeIntegrationViewModels(records);
}

export async function connectIntegration(id: IntegrationId): Promise<void> {
  await delay(MOCK_LATENCY_MS);
  useIntegrationsStore.getState().connect(id);
  useIntegrationsStore.getState().markSynced(id, "Initial connection established.");
}

export async function disconnectIntegration(id: IntegrationId): Promise<void> {
  await delay(MOCK_LATENCY_MS);
  useIntegrationsStore.getState().disconnect(id);
}

export async function syncIntegrationNow(id: IntegrationId): Promise<void> {
  const record = useIntegrationsStore.getState().getRecord(id);
  if (!record || record.status !== "connected") {
    throw new Error("Integration is not connected");
  }

  await delay(MOCK_LATENCY_MS);
  useIntegrationsStore
    .getState()
    .markSynced(id, `Manual sync completed for ${id.replace("-", " ")}.`);
}

export function updateIntegrationSettings(
  id: IntegrationId,
  settings: Partial<IntegrationSettings>
): void {
  useIntegrationsStore.getState().updateSettings(id, settings);
}

export function updateIntegrationSyncType(
  id: IntegrationId,
  syncType: IntegrationSyncType
): void {
  useIntegrationsStore.getState().setSyncType(id, syncType);
}
