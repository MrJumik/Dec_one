import type {
  Application,
  ApplicationStatus,
} from "@/features/applications/types/application.types";
import { fetchWithImpersonation } from "@/lib/auth/impersonation-client";

const BASE_PATH = "/api/applications";

async function readResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as {
    data?: T;
    message?: string;
  } | null;

  if (!response.ok) {
    throw new Error(payload?.message ?? `Application request failed (${response.status}).`);
  }

  return payload?.data ?? (null as T);
}

async function postAction<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetchWithImpersonation(BASE_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return readResponse<T>(response);
}

export const applicationApi = {
  async list(): Promise<Application[]> {
    const response = await fetchWithImpersonation(BASE_PATH, { cache: "no-store" });
    return (await readResponse<Application[] | null>(response)) ?? [];
  },

  async getById(id: string): Promise<Application | null> {
    const response = await fetchWithImpersonation(
      `${BASE_PATH}?id=${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );
    return readResponse<Application | null>(response);
  },

  async takeIntoWork(
    applicationId: string,
    ownerId: string,
    candidateId: string
  ): Promise<Application> {
    return postAction<Application>({
      action: "takeIntoWork",
      applicationId,
      ownerId,
      candidateId,
    });
  },

  async reassignOwner(applicationId: string, ownerId: string): Promise<Application> {
    return postAction<Application>({
      action: "reassignOwner",
      applicationId,
      ownerId,
    });
  },

  async updateStatus(applicationId: string, status: ApplicationStatus): Promise<void> {
    await postAction<null>({ action: "updateStatus", applicationId, status });
  },
};
