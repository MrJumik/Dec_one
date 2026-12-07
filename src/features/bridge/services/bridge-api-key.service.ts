import type { BridgeApiKeyRecord } from "@/features/bridge/types/bridge.types";

export interface CreatedBridgeApiKey {
  key: BridgeApiKeyRecord;
  rawKey: string;
}

async function readError(response: Response): Promise<Error> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "message" in body) {
      const message = (body as { message?: unknown }).message;
      if (typeof message === "string" && message) return new Error(message);
    }
  } catch {
    // Fall through to the status-based message.
  }

  return new Error(`Request failed with status ${response.status}.`);
}

export async function fetchBridgeApiKeys(): Promise<BridgeApiKeyRecord[]> {
  const response = await fetch("/api/settings/bridge-keys", { cache: "no-store" });
  if (!response.ok) throw await readError(response);

  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null || !("keys" in body)) {
    throw new Error("Malformed API key response.");
  }

  return (body as { keys: BridgeApiKeyRecord[] }).keys;
}

export async function createBridgeApiKey(name?: string): Promise<CreatedBridgeApiKey> {
  const response = await fetch("/api/settings/bridge-keys", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(name ? { name } : {}),
  });
  if (!response.ok) throw await readError(response);

  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null || !("data" in body)) {
    throw new Error("Malformed API key response.");
  }

  const data = (body as { data: Partial<CreatedBridgeApiKey> }).data;
  if (!data.key || typeof data.rawKey !== "string") {
    throw new Error("Malformed API key response.");
  }

  return { key: data.key, rawKey: data.rawKey };
}

export async function revokeBridgeApiKey(id: string): Promise<void> {
  const response = await fetch(`/api/settings/bridge-keys/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!response.ok) throw await readError(response);
}
