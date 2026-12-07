"use client";

const BASE_PATH = "/api/local/positions";

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as {
    data?: T;
    message?: string;
  } | null;

  if (!response.ok || !payload?.data) {
    throw new Error(payload?.message ?? `Position base request failed (${response.status}).`);
  }

  return payload.data;
}

async function setBaseIds(positionId: string, baseIds: string[]): Promise<void> {
  await parseResponse(
    await fetch(`${BASE_PATH}/${encodeURIComponent(positionId)}/base`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ baseIds }),
    })
  );
}

export const localPositionBaseApi = { setBaseIds };
