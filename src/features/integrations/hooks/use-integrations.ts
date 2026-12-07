"use client";

import { useMemo } from "react";

import { INTEGRATION_CATALOG } from "@/features/integrations/constants/integration-catalog";
import {
  connectIntegration,
  disconnectIntegration,
  getAllIntegrationViewModels,
  getIntegrationViewModel,
  syncIntegrationNow,
  updateIntegrationSettings,
  updateIntegrationSyncType,
} from "@/features/integrations/services/integration.service";
import { useIntegrationsStore } from "@/features/integrations/stores/integrations.store";
import type { IntegrationId } from "@/features/integrations/types/integration.types";

function useIntegrationsList() {
  const records = useIntegrationsStore((state) => state.records);

  return useMemo(() => getAllIntegrationViewModels(records), [records]);
}

function useIntegration(id: IntegrationId) {
  const records = useIntegrationsStore((state) => state.records);
  const syncLog = useIntegrationsStore((state) => state.syncLog);

  const integration = useMemo(() => getIntegrationViewModel(id, records), [id, records]);

  const activity = useMemo(
    () => syncLog.filter((entry) => entry.integrationId === id),
    [id, syncLog]
  );

  const catalogItem = INTEGRATION_CATALOG.find((item) => item.id === id);

  return {
    integration,
    catalogItem,
    activity,
    connect: () => connectIntegration(id),
    disconnect: () => disconnectIntegration(id),
    syncNow: () => syncIntegrationNow(id),
    updateSettings: updateIntegrationSettings.bind(null, id),
    updateSyncType: updateIntegrationSyncType.bind(null, id),
  };
}

export { useIntegrationsList, useIntegration };
