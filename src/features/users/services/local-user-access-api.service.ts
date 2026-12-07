"use client";

const BASE_PATH = "/api/local/users/base-access";

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as { data?: T; message?: string } | null;
  if (!response.ok || !payload?.data) {
    throw new Error(payload?.message ?? `Base access request failed (${response.status}).`);
  }
  return payload.data;
}

async function setBaseAccess(userId: string, baseIds: string[] | null): Promise<void> {
  await parseResponse(
    await fetch(BASE_PATH, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId, baseIds }),
    })
  );
}

async function importBaseAccess(grants: Record<string, string[] | null>): Promise<void> {
  await parseResponse(
    await fetch(BASE_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ grants }),
    })
  );
}

export const localUserAccessApi = {
  setBaseAccess,
  importBaseAccess,
};
