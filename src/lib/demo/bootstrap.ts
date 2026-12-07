import { applicationKeys } from "@/features/applications/constants/query-keys";
import { candidateKeys } from "@/features/candidates/constants/query-keys";
import {
  getDemoApplications,
  getDemoCandidatesList,
  seedCandidateExtensionsIfEmpty,
} from "@/lib/demo/demo-data.provider";
import { isPresentationMode } from "@/lib/demo/config";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import {
  syncApplicationListCache,
  syncCandidateListCache,
} from "@/lib/demo/sync-query-cache";
import { getQueryClient } from "@/lib/query/query-client";

let bootstrapped = false;

export function bootstrapPresentationData(options?: { force?: boolean }): void {
  if (!isPresentationMode() || isLocalSqliteDriver()) {
    return;
  }

  if (bootstrapped && !options?.force) {
    return;
  }

  bootstrapped = true;

  const candidates = getDemoCandidatesList();
  const applications = getDemoApplications();

  seedCandidateExtensionsIfEmpty(candidates);

  syncCandidateListCache(candidates);
  syncApplicationListCache(applications);

  getQueryClient().setQueryData(candidateKeys.list(), candidates);
  getQueryClient().setQueryData(applicationKeys.list(), applications);
}

export function resetPresentationBootstrapForTests(): void {
  bootstrapped = false;
}
