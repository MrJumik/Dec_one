import type { Candidate, CandidateRisk } from "@/features/candidates/types/candidate.types";
import type {
  CandidateFieldFormValues,
  CandidateFieldRule,
} from "@/features/candidate-fields/types/candidate-fields.types";
import { formValuesToCandidatePatch } from "@/features/candidate-fields/utils/candidate-field-mapper";
import { executeCandidateFieldRules } from "@/features/candidate-fields/utils/rule-engine";

export function buildCandidatePatchFromFormValues(
  values: CandidateFieldFormValues,
  rules: CandidateFieldRule[],
  existing?: Candidate
): { patch: Partial<Candidate>; warnings: string[] } {
  const patch = formValuesToCandidatePatch(values, existing);
  const currentRisk = (existing?.risk ?? patch.risk ?? "not_risky") as CandidateRisk;
  const ruleResult = executeCandidateFieldRules(rules, values, currentRisk);

  const riskReasons =
    ruleResult.riskReasons.length > 0 ? ruleResult.riskReasons : (existing?.riskReasons ?? []);

  return {
    patch: {
      ...patch,
      risk: ruleResult.risk ?? currentRisk,
      riskReasons,
      riskReason: riskReasons[0] ?? existing?.riskReason ?? "",
    },
    warnings: ruleResult.warnings,
  };
}
