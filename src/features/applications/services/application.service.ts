import type { QueryClient } from "@tanstack/react-query";

import { applicationApi } from "@/features/applications/services/application-api.service";
import { applicationKeys } from "@/features/applications/constants/query-keys";
import { useApplicationSeenStore } from "@/features/applications/stores/application-seen.store";
import { localEntityApi } from "@/features/candidates/services/local-entity-api.service";
import type {
  Application,
  ApplicationOwner,
  ApplicationStatus,
  RecruiterDecisionAction,
} from "@/features/applications/types/application.types";
import type { User } from "@/features/auth/types/auth.types";
import { mapApplicationToCandidate } from "@/features/integrations/services/google-sheets-application.mapper";
import { createCandidateRecord } from "@/features/candidates/services/candidate.service";
import { mapUserToCandidateOwner } from "@/features/candidates/services/candidate-ownership.service";
import { mapUserToApplicationOwner } from "@/features/applications/services/application-ownership.service";
import { fetchWithImpersonation } from "@/lib/auth/impersonation-client";
import { isPresentationMode } from "@/lib/demo/config";
import { addDemoCandidate } from "@/lib/demo/demo-data.provider";
import { clearDemoApplications } from "@/lib/demo/demo-applications.store";
import {
  getDemoApplicationById,
  getDemoApplications,
  takeDemoApplicationIntoWork,
  updateDemoApplication,
} from "@/lib/demo/demo-applications.store";
import {
  syncApplicationInCache,
  syncApplicationListCache,
  syncCandidateInCache,
} from "@/lib/demo/sync-query-cache";
import { useWorkflowStore } from "@/features/workflow/stores/workflow.store";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import { getQueryClient } from "@/lib/query/query-client";

const DECISION_STATUS_MAP: Record<RecruiterDecisionAction, ApplicationStatus> = {
  approve: "approved",
  reject: "rejected",
  need_more_info: "needs_info",
  assign_recruiter: "assigned",
};

export function invalidateApplicationQueries(client: QueryClient = getQueryClient()): void {
  if (isPresentationMode()) {
    syncApplicationListCache(getDemoApplications());
    return;
  }
  void client.invalidateQueries({ queryKey: applicationKeys.all });
}

export async function fetchAllApplications(): Promise<Application[]> {
  if (isPresentationMode()) {
    return getDemoApplications().map((application) => ({
      ...application,
      owner: application.owner ? { ...application.owner } : null,
    }));
  }
  return applicationApi.list();
}

export async function fetchApplicationById(id: string): Promise<Application | null> {
  if (isPresentationMode()) {
    return getDemoApplicationById(id);
  }
  return applicationApi.getById(id);
}

/**
 * Clears applications only. In local modes the browser store is emptied first
 * so the pending debounced save mirrors an empty list instead of restoring rows.
 */
export async function clearApplications(): Promise<void> {
  const clearSeen = () => useApplicationSeenStore.getState().clearSeen();

  if (isLocalSqliteDriver()) {
    clearDemoApplications();
    await localEntityApi.clear("applications");
    syncApplicationListCache([]);
    clearSeen();
    return;
  }

  if (isPresentationMode()) {
    clearDemoApplications();
    syncApplicationListCache([]);
    clearSeen();
    return;
  }

  const response = await fetchWithImpersonation("/api/applications/clear", { method: "POST" });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? "Не вдалося очистити заявки.");
  }

  invalidateApplicationQueries();
}

export async function takeApplicationIntoWork(
  application: Application,
  user: User,
): Promise<Application | undefined> {
  if (application.owner) {
    return undefined;
  }

  const owner = mapUserToCandidateOwner(user);
  const applicationOwner = mapUserToApplicationOwner(user);
  const candidate = mapApplicationToCandidate(application, owner);

  if (isPresentationMode()) {
    const created = addDemoCandidate({
      ...candidate,
      id: application.candidateId ?? `demo-c-from-app-${application.id}`,
    });
    syncCandidateInCache(created);

    const updated = takeDemoApplicationIntoWork(
      application.id,
      applicationOwner,
      created.id
    );
    if (updated) {
      syncApplicationInCache(updated);
      syncApplicationListCache(getDemoApplications());
      useWorkflowStore.getState().bumpRevision();
    }
    return updated ?? undefined;
  }

  const createResult = await createCandidateRecord(candidate, { allowDuplicate: true });

  if (!createResult.success) {
    throw new Error("Failed to create candidate from application");
  }

  const updated = await applicationApi.takeIntoWork(
    application.id,
    user.id,
    createResult.candidate.id,
  );

  invalidateApplicationQueries();
  return updated;
}

export async function reassignApplicationOwner(
  applicationId: string,
  owner: ApplicationOwner,
): Promise<Application> {
  if (isPresentationMode()) {
    const updated = updateDemoApplication(applicationId, {
      owner,
      status: "assigned",
      assignedAt: new Date().toISOString(),
      isNew: false,
    });
    if (!updated) {
      throw new Error("Application not found");
    }
    syncApplicationInCache(updated);
    syncApplicationListCache(getDemoApplications());
    useWorkflowStore.getState().bumpRevision();
    return updated;
  }

  const updated = await applicationApi.reassignOwner(applicationId, owner.id);
  invalidateApplicationQueries();
  return updated;
}

export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus,
): Promise<void> {
  if (isPresentationMode()) {
    const updated = updateDemoApplication(applicationId, {
      status,
      isNew: status === "new",
    });
    if (updated) {
      syncApplicationInCache(updated);
    }
    return;
  }

  await applicationApi.updateStatus(applicationId, status);
  invalidateApplicationQueries();
}

export async function recordApplicationDecision(
  applicationId: string,
  action: RecruiterDecisionAction,
): Promise<void> {
  await updateApplicationStatus(applicationId, DECISION_STATUS_MAP[action]);
}
