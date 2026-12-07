"use client";

const BASE_PATH = "/api/local/user-credentials";

async function setPassword(userId: string, password: string): Promise<void> {
  const response = await fetch(BASE_PATH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ userId, password }),
  });

  const payload = (await response.json().catch(() => null)) as
    | { data?: { success?: boolean }; message?: string }
    | null;

  if (!response.ok || !payload?.data?.success) {
    throw new Error(payload?.message ?? `Password persistence failed (${response.status}).`);
  }
}

export const localUserCredentialsApi = {
  setPassword,
};
