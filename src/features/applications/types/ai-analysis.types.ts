export type AIRecommendationLevel =
  | "highly_recommended"
  | "recommended"
  | "needs_manual_review"
  | "not_recommended";

export type TechnicalMatchLevel =
  | "excellent"
  | "strong"
  | "average"
  | "weak";

export type AvailabilityLevel =
  | "ready_immediately"
  | "two_weeks"
  | "one_month"
  | "negotiable";

export type RiskIndicatorLevel = "green" | "yellow" | "red";

export type RiskIndicatorId =
  | "relatives_rf"
  | "relatives_tot"
  | "military_status"
  | "missing_documents"
  | "incomplete_questionnaire";

export interface SkillRating {
  id: string;
  nameKey: string;
  rating: number;
  maxRating?: number;
}

export interface RiskIndicator {
  id: RiskIndicatorId;
  level: RiskIndicatorLevel;
}

export interface AITimelineStep {
  id: string;
  labelKey: string;
  completedAt: string;
  isComplete: boolean;
}

export interface CandidateAIAnalysis {
  applicationId: string;
  generatedAt: string;
  recommendation: AIRecommendationLevel;
  technicalMatchScore: number;
  technicalMatchLevel: TechnicalMatchLevel;
  skills: SkillRating[];
  experienceSummaryKeys: string[];
  availability: AvailabilityLevel;
  riskIndicators: RiskIndicator[];
  notesKey: string;
  timeline: AITimelineStep[];
  confidenceScore: number;
  confidenceExplanationKey: string;
}

export function getTechnicalMatchLevel(score: number): TechnicalMatchLevel {
  if (score >= 90) return "excellent";
  if (score >= 75) return "strong";
  if (score >= 60) return "average";
  return "weak";
}
