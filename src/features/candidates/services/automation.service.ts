import type {
  AutomationAdapter,
  OnboardingInput,
  OnboardingResult,
  SecurityCheckInput,
  SecurityCheckResult,
} from "@/features/candidates/types/automation.types";
import {
  formatAutomationDate,
  generateOnboardingKey,
  generateOnboardingSubtasks,
  generateSecurityCheckKey,
} from "@/features/candidates/utils/automation-helpers";
import type { Candidate } from "@/features/candidates/types/candidate.types";

/**
 * Mock adapter simulating future Make.com → Jira automation.
 * Replace with a real HTTP adapter when integrations are wired.
 */
class MockAutomationAdapter implements AutomationAdapter {
  constructor(private readonly getCandidates: () => Candidate[]) {}

  async createSecurityCheckTask(
    candidateId: string,
    payload: SecurityCheckInput
  ): Promise<SecurityCheckResult> {
    void candidateId;
    void payload;
    await delay(400);

    return {
      jiraKey: generateSecurityCheckKey(this.getCandidates()),
      createdAt: formatAutomationDate(),
    };
  }

  async createOnboarding(
    _candidateId: string,
    payload: OnboardingInput
  ): Promise<OnboardingResult> {
    await delay(500);

    const jiraKey = generateOnboardingKey(this.getCandidates());
    const subtasks = generateOnboardingSubtasks(jiraKey, payload.checklist);

    return {
      jiraKey,
      subtasks,
      createdAt: formatAutomationDate(),
    };
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createAutomationAdapter(getCandidates: () => Candidate[]): AutomationAdapter {
  return new MockAutomationAdapter(getCandidates);
}

export { createAutomationAdapter, MockAutomationAdapter };
