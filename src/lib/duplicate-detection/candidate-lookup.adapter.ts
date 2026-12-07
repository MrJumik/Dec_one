import { getCachedCandidates } from "@/features/candidates/services/candidate.service";
import type {
  CandidateLookupPort,
  CandidateLookupRecord,
} from "@/lib/duplicate-detection/types";
import { phonesMatch } from "@/lib/duplicate-detection/normalize-phone";

function toLookupRecord(candidate: {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  stage: CandidateLookupRecord["stage"];
  recruiter: string;
  createdAt: string;
}): CandidateLookupRecord {
  return {
    id: candidate.id,
    fullName: candidate.fullName,
    phone: candidate.phone,
    email: candidate.email,
    stage: candidate.stage,
    recruiter: candidate.recruiter,
    createdAt: candidate.createdAt,
  };
}

export function createCandidateLookupAdapter(
  getCandidates: () => ReturnType<typeof getCachedCandidates> = getCachedCandidates
): CandidateLookupPort {
  return {
    findByPhone(phone: string) {
      const match = getCandidates().find((candidate) => phonesMatch(candidate.phone, phone));
      return match ? toLookupRecord(match) : null;
    },

    findByEmail(email: string) {
      const normalized = email.trim().toLowerCase();
      const match = getCandidates().find(
        (candidate) => candidate.email.trim().toLowerCase() === normalized
      );
      return match ? toLookupRecord(match) : null;
    },
  };
}

export const defaultCandidateLookup = createCandidateLookupAdapter();
