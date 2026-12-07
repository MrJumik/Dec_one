import type { CandidateRisk } from "@/features/candidates/types/candidate.types";

export const RISK_REASONS: Record<CandidateRisk, string[]> = {
  not_risky: [
    "Clean employment history with verified references.",
    "Completed background screening with no flags.",
    "Stable work record across previous roles.",
    "All documentation verified and up to date.",
  ],
  moderate: [
    "Gap in employment history requires clarification.",
    "Pending reference check from previous employer.",
    "Minor discrepancy in submitted documents.",
    "Relocation timeline needs confirmation.",
  ],
  high: [
    "Failed initial security screening review.",
    "Incomplete or unverified identity documents.",
    "Conflicting information in application materials.",
    "Previous role termination flagged for review.",
  ],
};

export function getRiskReason(risk: CandidateRisk, seed: string): string {
  const reasons = RISK_REASONS[risk];
  const index = seed.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return reasons[index % reasons.length];
}
