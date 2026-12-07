import {
  IMPERSONATION_HEADER,
  IMPERSONATION_STORAGE_KEY,
} from "@/lib/auth/session-token-types";

export function readImpersonationTokenFromStorage(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.sessionStorage.getItem(IMPERSONATION_STORAGE_KEY);
}

export function impersonationHeaders(): HeadersInit {
  const token = readImpersonationTokenFromStorage();
  return token ? { [IMPERSONATION_HEADER]: token } : {};
}

export async function fetchWithImpersonation(
  input: string,
  init?: RequestInit
): Promise<Response> {
  const headers = new Headers(init?.headers);
  const token = readImpersonationTokenFromStorage();
  if (token) {
    headers.set(IMPERSONATION_HEADER, token);
  }

  return fetch(input, { ...init, headers, cache: "no-store" });
}
