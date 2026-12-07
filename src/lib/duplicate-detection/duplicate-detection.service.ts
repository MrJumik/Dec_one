import type {
  CandidateLookupPort,
  DuplicateMatch,
  DuplicateSearchInput,
  FindDuplicateOptions,
} from "@/lib/duplicate-detection/types";
import { isPhoneSearchable } from "@/lib/duplicate-detection/normalize-phone";

export class DuplicateDetectionService {
  constructor(private readonly lookup: CandidateLookupPort) {}

  findByPhone(phone: string, options?: FindDuplicateOptions): DuplicateMatch | null {
    const trimmed = phone.trim();
    if (!isPhoneSearchable(trimmed)) {
      return null;
    }

    const candidate = this.lookup.findByPhone(trimmed);
    if (!candidate) {
      return null;
    }

    if (options?.excludeCandidateId && candidate.id === options.excludeCandidateId) {
      return null;
    }

    return {
      candidateId: candidate.id,
      matchedBy: "phone",
      candidate,
    };
  }

  findByEmail(email: string, options?: FindDuplicateOptions): DuplicateMatch | null {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !this.lookup.findByEmail) {
      return null;
    }

    const candidate = this.lookup.findByEmail(trimmed);
    if (!candidate) {
      return null;
    }

    if (options?.excludeCandidateId && candidate.id === options.excludeCandidateId) {
      return null;
    }

    return {
      candidateId: candidate.id,
      matchedBy: "email",
      candidate,
    };
  }

  findByLinkedIn(profileUrl: string, options?: FindDuplicateOptions): DuplicateMatch | null {
    const trimmed = profileUrl.trim();
    if (!trimmed || !this.lookup.findByLinkedIn) {
      return null;
    }

    const candidate = this.lookup.findByLinkedIn(trimmed);
    if (!candidate) {
      return null;
    }

    if (options?.excludeCandidateId && candidate.id === options.excludeCandidateId) {
      return null;
    }

    return {
      candidateId: candidate.id,
      matchedBy: "linkedin",
      candidate,
    };
  }

  findByTelegram(handle: string, options?: FindDuplicateOptions): DuplicateMatch | null {
    const trimmed = handle.trim();
    if (!trimmed || !this.lookup.findByTelegram) {
      return null;
    }

    const candidate = this.lookup.findByTelegram(trimmed);
    if (!candidate) {
      return null;
    }

    if (options?.excludeCandidateId && candidate.id === options.excludeCandidateId) {
      return null;
    }

    return {
      candidateId: candidate.id,
      matchedBy: "telegram",
      candidate,
    };
  }

  /**
   * Primary entry point. Phone is required; additional channels are checked when provided.
   */
  findDuplicate(input: DuplicateSearchInput, options?: FindDuplicateOptions): DuplicateMatch | null {
    const phone = input.phone?.trim() ?? "";
    if (!phone) {
      return null;
    }

    const phoneMatch = this.findByPhone(phone, options);
    if (phoneMatch) {
      return phoneMatch;
    }

    if (input.email?.trim()) {
      const emailMatch = this.findByEmail(input.email, options);
      if (emailMatch) {
        return emailMatch;
      }
    }

    if (input.linkedIn?.trim()) {
      const linkedInMatch = this.findByLinkedIn(input.linkedIn, options);
      if (linkedInMatch) {
        return linkedInMatch;
      }
    }

    if (input.telegram?.trim()) {
      const telegramMatch = this.findByTelegram(input.telegram, options);
      if (telegramMatch) {
        return telegramMatch;
      }
    }

    return null;
  }
}
