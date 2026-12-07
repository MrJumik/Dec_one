export {
  DuplicateDetectionService,
  duplicateDetectionService,
} from "@/lib/duplicate-detection";

export type {
  DuplicateMatch,
  FindDuplicateOptions,
} from "@/lib/duplicate-detection";

import {
  DuplicateDetectionService,
  type CandidateLookupPort,
  type FindDuplicateOptions,
} from "@/lib/duplicate-detection";

/** @deprecated Use duplicateDetectionService.findDuplicate */
export function detectCandidateDuplicate(
  input: { phone: string },
  lookup: CandidateLookupPort,
  options?: FindDuplicateOptions
) {
  return new DuplicateDetectionService(lookup).findDuplicate(input, options);
}
