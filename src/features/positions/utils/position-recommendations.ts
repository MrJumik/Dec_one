import type { Candidate } from "@/features/candidates/types/candidate.types";
import { normalizeKeywords } from "@/features/candidates/utils/candidate-keywords";
import type { Position } from "@/features/positions/types/position.types";

export interface CandidateRecommendation {
  candidate: Candidate;
  /** Candidate keyword spellings that exactly match a vacancy keyword. */
  matchedKeywords: string[];
  score: number;
}

/**
 * Ranks candidates by exact, case-insensitive vacancy/candidate keyword matches.
 * Candidates already assigned to the vacancy are excluded.
 */
export function getRecommendedCandidates(
  position: Pick<Position, "name" | "keywords">,
  candidates: readonly Candidate[]
): CandidateRecommendation[] {
  const positionKeywords = new Set(
    normalizeKeywords(position.keywords).map((keyword) => keyword.toLocaleLowerCase())
  );

  if (positionKeywords.size === 0) return [];

  return candidates
    .filter((candidate) => candidate.position !== position.name)
    .map((candidate): CandidateRecommendation => {
      const matchedKeywords = normalizeKeywords(candidate.keywords).filter((keyword) =>
        positionKeywords.has(keyword.toLocaleLowerCase())
      );

      return {
        candidate,
        matchedKeywords,
        score: matchedKeywords.length,
      };
    })
    .filter((recommendation) => recommendation.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.candidate.fullName.localeCompare(b.candidate.fullName)
    );
}
