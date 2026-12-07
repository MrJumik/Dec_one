import type { AIAnalysisRequest } from "@/lib/ai/types";
import { getDefaultAnalysis } from "@/features/applications/constants/ai-analysis.defaults";
import type { CandidateAIAnalysis } from "@/features/applications/types/ai-analysis.types";

const MOCK_LATENCY_MS = 400;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Mock AI analysis provider.
 * Replace this module with an OpenAI-backed adapter implementing the same contract.
 */
export async function fetchCandidateAIAnalysis(
  request: AIAnalysisRequest,
): Promise<CandidateAIAnalysis> {
  await delay(MOCK_LATENCY_MS);
  return getDefaultAnalysis(request.applicationId);
}

export function getCachedCandidateAIAnalysis(
  applicationId: string,
): CandidateAIAnalysis | undefined {
  return getDefaultAnalysis(applicationId);
}
