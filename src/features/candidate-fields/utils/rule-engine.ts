import type { CandidateRisk } from "@/features/candidates/types/candidate.types";
import type {
  CandidateFieldFormValues,
  CandidateFieldRule,
  CandidateFieldRuleOperator,
  CandidateFieldValue,
  CandidateRuleExecutionResult,
} from "@/features/candidate-fields/types/candidate-fields.types";

const RISK_PRIORITY: Record<CandidateRisk, number> = {
  not_risky: 0,
  moderate: 1,
  high: 2,
};

function compareValues(
  operator: CandidateFieldRuleOperator,
  actual: CandidateFieldValue,
  expected?: CandidateFieldValue
): boolean {
  switch (operator) {
    case "is_true":
      return actual === true;
    case "is_false":
      return actual === false || actual === undefined || actual === null;
    case "equals":
      return actual === expected;
    case "not_equals":
      return actual !== expected;
    case "contains":
      if (Array.isArray(actual)) {
        return expected ? actual.includes(String(expected)) : false;
      }
      return typeof actual === "string" && typeof expected === "string"
        ? actual.includes(expected)
        : false;
    default:
      return false;
  }
}

export function executeCandidateFieldRules(
  rules: CandidateFieldRule[],
  values: CandidateFieldFormValues,
  currentRisk: CandidateRisk = "not_risky"
): CandidateRuleExecutionResult {
  let risk: CandidateRisk = currentRisk;
  const riskReasons: string[] = [];
  const warnings: string[] = [];

  const enabledRules = [...rules]
    .filter((rule) => rule.enabled)
    .sort((a, b) => a.order - b.order);

  for (const rule of enabledRules) {
    const actual = values[rule.fieldKey];
    const matched = compareValues(rule.operator, actual, rule.value);

    if (!matched) {
      continue;
    }

    if (rule.outcome.type === "set_risk" && rule.outcome.risk) {
      if (RISK_PRIORITY[rule.outcome.risk] >= RISK_PRIORITY[risk]) {
        risk = rule.outcome.risk;
      }
      riskReasons.push(rule.outcome.message);
    }

    if (rule.outcome.type === "add_risk_reason") {
      riskReasons.push(rule.outcome.message);
    }

    if (rule.outcome.type === "add_warning") {
      warnings.push(rule.outcome.message);
    }
  }

  return {
    risk,
    riskReasons: [...new Set(riskReasons)],
    warnings: [...new Set(warnings)],
  };
}
