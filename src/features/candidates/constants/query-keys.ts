import type { GetAllCandidatesOptions } from "@/lib/local-db/candidate-db.types";

export const candidateKeys = {
  all: ["candidates"] as const,
  lists: () => [...candidateKeys.all, "list"] as const,
  list: (options: GetAllCandidatesOptions = {}) =>
    [...candidateKeys.lists(), options] as const,
  details: () => [...candidateKeys.all, "detail"] as const,
  detail: (id: string) => [...candidateKeys.details(), id] as const,
  restricted: (id: string) => [...candidateKeys.all, "restricted", id] as const,
};
