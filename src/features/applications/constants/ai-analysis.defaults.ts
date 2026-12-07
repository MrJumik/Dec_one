import type { CandidateAIAnalysis } from "@/features/applications/types/ai-analysis.types";

export function getDefaultAnalysis(applicationId: string): CandidateAIAnalysis {
  return {
    applicationId,
    generatedAt: new Date().toISOString(),
    recommendation: "needs_manual_review",
    technicalMatchScore: 65,
    technicalMatchLevel: "average",
    skills: [],
    experienceSummaryKeys: [],
    availability: "negotiable",
    riskIndicators: [
      { id: "relatives_rf", level: "yellow" },
      { id: "relatives_tot", level: "yellow" },
      { id: "military_status", level: "yellow" },
      { id: "missing_documents", level: "yellow" },
      { id: "incomplete_questionnaire", level: "yellow" },
    ],
    notesKey: "defaultNotes",
    timeline: [],
    confidenceScore: 50,
    confidenceExplanationKey: "limitedData",
  };
}

export function getAIAnalysisForApplication(applicationId: string): CandidateAIAnalysis {
  return getDefaultAnalysis(applicationId);
}
