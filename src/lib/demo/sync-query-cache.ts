import { applicationKeys } from "@/features/applications/constants/query-keys";
import type { Application } from "@/features/applications/types/application.types";
import { candidateKeys } from "@/features/candidates/constants/query-keys";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  mergeCandidateExtensions,
  mergeCandidatesWithExtensions,
} from "@/features/candidates/utils/merge-candidate-extensions";
import { getQueryClient } from "@/lib/query/query-client";

export function syncCandidateListCache(candidates: Candidate[]): void {
  const merged = mergeCandidatesWithExtensions(candidates);
  const client = getQueryClient();
  const queries = client.getQueriesData<Candidate[]>({ queryKey: candidateKeys.lists() });
  if (queries.length === 0) {
    client.setQueryData(candidateKeys.list(), merged);
    return;
  }
  for (const [key] of queries) {
    client.setQueryData(key, merged);
  }
}

export function syncCandidateInCache(candidate: Candidate): void {
  const merged = mergeCandidateExtensions(candidate);
  const client = getQueryClient();
  const queries = client.getQueriesData<Candidate[]>({ queryKey: candidateKeys.lists() });
  if (queries.length === 0) {
    client.setQueryData(candidateKeys.list(), [merged]);
  } else {
    for (const [key, current] of queries) {
      const list = current ?? [];
      const exists = list.some((item) => item.id === merged.id);
      client.setQueryData(
        key,
        exists ? list.map((item) => (item.id === merged.id ? merged : item)) : [merged, ...list]
      );
    }
  }
  client.setQueryData(candidateKeys.detail(merged.id), merged);
}

export function removeCandidateFromCache(id: string): void {
  const client = getQueryClient();
  const queries = client.getQueriesData<Candidate[]>({ queryKey: candidateKeys.lists() });
  for (const [key, current] of queries) {
    client.setQueryData(
      key,
      (current ?? []).filter((item) => item.id !== id)
    );
  }
  client.removeQueries({ queryKey: candidateKeys.detail(id) });
}

export function syncApplicationListCache(applications: Application[]): void {
  getQueryClient().setQueryData(applicationKeys.list(), cloneApplications(applications));
}

export function syncApplicationInCache(application: Application): void {
  const client = getQueryClient();
  const listKey = applicationKeys.list();
  const current = client.getQueryData<Application[]>(listKey) ?? [];
  const exists = current.some((item) => item.id === application.id);
  const nextList = exists
    ? current.map((item) => (item.id === application.id ? cloneApplication(application) : item))
    : [cloneApplication(application), ...current];

  client.setQueryData(listKey, nextList);
  client.setQueryData(applicationKeys.detail(application.id), cloneApplication(application));
}

function cloneApplication(application: Application): Application {
  return {
    ...application,
    owner: application.owner ? { ...application.owner } : null,
    questionnaireAnswers: application.questionnaireAnswers.map((answer) => ({ ...answer })),
    activity: application.activity.map((event) => ({ ...event })),
  };
}

function cloneApplications(applications: Application[]): Application[] {
  return applications.map(cloneApplication);
}
