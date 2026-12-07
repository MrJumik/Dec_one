/**
 * Shared AI analysis contracts.
 * Feature UI uses mock services today; OpenAI (or another provider) will implement these later.
 */

import type { CandidateAIAnalysis } from "@/features/applications/types/ai-analysis.types";

export interface AIAnalysisRequest {
  applicationId: string;
  questionnaireAnswers: Record<string, string>;
  vacancyTitle?: string;
}

export interface AIAnalysisProvider {
  analyze(request: AIAnalysisRequest): Promise<CandidateAIAnalysis>;
}

export interface AIAnalysisProviderResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}
