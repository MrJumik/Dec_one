export {
  DuplicateDetectionService,
} from "@/lib/duplicate-detection/duplicate-detection.service";
export {
  createCandidateLookupAdapter,
  defaultCandidateLookup,
} from "@/lib/duplicate-detection/candidate-lookup.adapter";
export {
  buildDuplicateSearchInput,
  validateCandidateCreate,
  type CreateCandidateOptions,
} from "@/lib/duplicate-detection/candidate-create.service";
export {
  buildDuplicatePhoneIndex,
  filterDuplicateCandidates,
  findLinkedDuplicateCandidateId,
  getDuplicateCandidateIds,
  isDuplicateCandidate,
  type CandidatePhoneRecord,
} from "@/lib/duplicate-detection/duplicate-index";
export {
  isPhoneSearchable,
  MIN_PHONE_LENGTH,
  normalizePhone,
  phonesMatch,
} from "@/lib/duplicate-detection/normalize-phone";
export { toDuplicateLookupRecord } from "@/lib/duplicate-detection/duplicate-lookup";
export type { DuplicateLookupCandidateSource } from "@/lib/duplicate-detection/duplicate-lookup";
export type {
  AddCandidateResult,
  CandidateLookupPort,
  CandidateLookupRecord,
  DuplicateMatch,
  DuplicateMatchField,
  DuplicateSearchInput,
  FindDuplicateOptions,
} from "@/lib/duplicate-detection/types";

import { defaultCandidateLookup } from "@/lib/duplicate-detection/candidate-lookup.adapter";
import { DuplicateDetectionService } from "@/lib/duplicate-detection/duplicate-detection.service";

/** Application-wide singleton backed by the Candidates store. */
export const duplicateDetectionService = new DuplicateDetectionService(defaultCandidateLookup);
