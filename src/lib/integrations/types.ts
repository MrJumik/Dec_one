/**
 * Shared integration adapter contracts.
 * Feature UI uses mock services today; real adapters will implement these interfaces.
 */

export type IntegrationProviderId =
  | "google-sheets"
  | "google-drive"
  | "jira"
  | "cleverstaff"
  | "future-apis";

export interface IntegrationAdapterConnectResult {
  ok: boolean;
  message?: string;
}

export interface IntegrationAdapterSyncResult {
  ok: boolean;
  syncedAt: string;
  message?: string;
}

export interface IntegrationAdapter {
  id: IntegrationProviderId;
  connect(): Promise<IntegrationAdapterConnectResult>;
  disconnect(): Promise<IntegrationAdapterConnectResult>;
  syncNow(): Promise<IntegrationAdapterSyncResult>;
}
