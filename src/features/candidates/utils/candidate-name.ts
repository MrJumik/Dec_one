import type { Candidate, CandidateNameSource } from "@/features/candidates/types/candidate.types";
import {
  detectNameScript,
  transliterateLatinToUkrainian,
} from "@/lib/transliteration/latin-ukrainian";
import { transliterateUkrainianToLatin } from "@/lib/transliteration/ukrainian-latin";

export interface CandidateNameFields {
  fullName: string;
  fullNameEn: string;
  fullNameEnSource: CandidateNameSource;
}

type CandidateNameInput = Pick<Candidate, "fullName"> &
  Partial<Pick<Candidate, "fullNameEn" | "fullNameEnSource">>;

type NameUpdate = Partial<Pick<Candidate, "fullName" | "fullNameEn" | "fullNameEnSource">>;

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

function isCyrillic(value: string): boolean {
  return detectNameScript(value) === "cyrillic";
}

function resolveFromUkrainian(
  fullName: string,
  current?: Partial<Pick<Candidate, "fullNameEn" | "fullNameEnSource">>
): CandidateNameFields {
  const generated = transliterateUkrainianToLatin(fullName);

  if (current?.fullNameEnSource === "manual" && clean(current.fullNameEn)) {
    return {
      fullName,
      fullNameEn: clean(current.fullNameEn),
      fullNameEnSource: "manual",
    };
  }

  return {
    fullName,
    fullNameEn: generated,
    fullNameEnSource: "auto",
  };
}

function resolveFromLatin(fullNameEn: string): CandidateNameFields {
  const fullName = transliterateLatinToUkrainian(fullNameEn);

  return {
    fullName: fullName || fullNameEn,
    fullNameEn,
    fullNameEnSource: "auto",
  };
}

/**
 * Resolves both stored name variants. Manual English values are preserved;
 * otherwise the missing variant is generated locally in either direction.
 */
export function resolveCandidateNameFields(
  fullName: string,
  current?: Partial<Pick<Candidate, "fullNameEn" | "fullNameEnSource">>
): CandidateNameFields {
  const normalized = clean(fullName);

  if (detectNameScript(normalized) === "latin") {
    return resolveFromLatin(normalized);
  }

  if (isCyrillic(normalized) || !current?.fullNameEn) {
    return resolveFromUkrainian(normalized, current);
  }

  return {
    fullName: normalized,
    fullNameEn: clean(current.fullNameEn),
    fullNameEnSource: current.fullNameEnSource === "manual" ? "manual" : "auto",
  };
}

/** Fills missing name variants on records created before bilingual names existed. */
export function ensureCandidateNameFields<T extends CandidateNameInput>(
  candidate: T
): T & CandidateNameFields {
  return {
    ...candidate,
    ...resolveCandidateNameFields(candidate.fullName, candidate),
  };
}

/**
 * Applies a candidate edit with bidirectional, source-aware name rules:
 * - a Ukrainian primary name regenerates an automatic English variant;
 * - a Latin primary name generates the Ukrainian variant and keeps the Latin
 *   spelling as the English variant;
 * - an explicit English edit is marked manual and is never overwritten;
 * - clearing the alternative field restores automatic transliteration.
 */
export function resolveCandidateNameUpdate(
  updates: NameUpdate,
  previous?: CandidateNameInput
): NameUpdate {
  if (
    updates.fullName === undefined &&
    updates.fullNameEn === undefined &&
    updates.fullNameEnSource === undefined
  ) {
    return {};
  }

  const previousName = previous ? ensureCandidateNameFields(previous) : undefined;

  if (updates.fullName !== undefined) {
    const fullName = clean(updates.fullName);
    if (detectNameScript(fullName) === "latin") {
      return resolveFromLatin(fullName);
    }

    const generatedEn = transliterateUkrainianToLatin(fullName);
    const englishInput = updates.fullNameEn;

    if (englishInput !== undefined) {
      const fullNameEn = clean(englishInput);
      if (!fullNameEn) {
        return { fullName, fullNameEn: generatedEn, fullNameEnSource: "auto" };
      }

      const explicitlyManual =
        updates.fullNameEnSource === "manual" ||
        fullNameEn !== generatedEn ||
        (updates.fullNameEnSource === undefined && previousName?.fullNameEnSource === "manual");

      return {
        fullName,
        fullNameEn,
        fullNameEnSource: explicitlyManual ? "manual" : "auto",
      };
    }

    if (
      previousName?.fullNameEnSource === "manual" &&
      clean(previousName.fullNameEn) &&
      !isCyrillic(previousName.fullNameEn)
    ) {
      return {
        fullName,
        fullNameEn: clean(previousName.fullNameEn),
        fullNameEnSource: "manual",
      };
    }

    return { fullName, fullNameEn: generatedEn, fullNameEnSource: "auto" };
  }

  if (updates.fullNameEn !== undefined) {
    const fullNameEn = clean(updates.fullNameEn);
    // Use the stored primary name for script detection. The normalized copy
    // may already have been transliterated into Ukrainian by the resolver.
    const rawFullName = previous?.fullName ?? previousName?.fullName ?? "";
    const previousIsLatin = detectNameScript(rawFullName) === "latin";
    const fallbackFullName = previousIsLatin
      ? rawFullName
      : (previousName?.fullName ?? rawFullName);
    const generatedFromPrevious = previousIsLatin
      ? ""
      : transliterateUkrainianToLatin(fallbackFullName);

    if (!fullNameEn) {
      const ukrainianName = previousIsLatin
        ? transliterateLatinToUkrainian(fallbackFullName) || fallbackFullName
        : fallbackFullName;
      return resolveFromUkrainian(ukrainianName);
    }

    if (isCyrillic(fullNameEn)) {
      return {
        fullName: fullNameEn,
        ...(() => {
          const generated = transliterateUkrainianToLatin(fullNameEn);
          return { fullNameEn: generated, fullNameEnSource: "auto" as const };
        })(),
      };
    }

    const explicitlyManual =
      updates.fullNameEnSource === "manual" ||
      (updates.fullNameEnSource === undefined &&
        (previousName?.fullNameEnSource === "manual" ||
          (!previousIsLatin && fullNameEn !== generatedFromPrevious)));

    const resolvedFullName =
      previousIsLatin || !fallbackFullName
        ? transliterateLatinToUkrainian(fullNameEn) || fullNameEn
        : fallbackFullName;

    return {
      fullName: resolvedFullName,
      fullNameEn,
      fullNameEnSource: explicitlyManual ? "manual" : "auto",
    };
  }

  if (updates.fullNameEnSource === "auto") {
    return resolveFromUkrainian(previousName?.fullName ?? "");
  }

  if (
    previousName?.fullNameEnSource === "manual" &&
    clean(previousName.fullNameEn)
  ) {
    return {
      fullName: previousName.fullName,
      fullNameEn: clean(previousName.fullNameEn),
      fullNameEnSource: "manual",
    };
  }

  return resolveFromUkrainian(previousName?.fullName ?? "");
}
