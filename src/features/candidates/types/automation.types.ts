export type AutomationWorkflowStatus = "pending" | "created" | "approved";

export interface SecurityCheckAutomation {
  status: AutomationWorkflowStatus;
  jiraKey?: string;
  securityBoard?: string;
  description?: string;
  createdAt?: string;
}

export interface OnboardingChecklist {
  equipment: boolean;
  corporateAccounts: boolean;
  documents: boolean;
  nda: boolean;
  training: boolean;
}

export interface OnboardingAutomation {
  status: AutomationWorkflowStatus;
  jiraKey?: string;
  startDate?: string;
  recruiter?: string;
  checklist?: OnboardingChecklist;
  subtasks?: string[];
  createdAt?: string;
}

export interface CleverStaffAutomation {
  exported: boolean;
}

export interface GoogleDriveAutomation {
  connected: boolean;
}

export interface CandidateAutomationState {
  securityCheck: SecurityCheckAutomation;
  onboarding: OnboardingAutomation;
  cleverStaff: CleverStaffAutomation;
  googleDrive: GoogleDriveAutomation;
}

export interface SecurityCheckInput {
  securityBoard: string;
  description: string;
}

export interface OnboardingInput {
  startDate: string;
  recruiter: string;
  checklist: OnboardingChecklist;
}

export interface SecurityCheckResult {
  jiraKey: string;
  createdAt: string;
}

export interface OnboardingResult {
  jiraKey: string;
  subtasks: string[];
  createdAt: string;
}

export interface AutomationAdapter {
  createSecurityCheckTask(
    candidateId: string,
    payload: SecurityCheckInput
  ): Promise<SecurityCheckResult>;
  createOnboarding(
    candidateId: string,
    payload: OnboardingInput
  ): Promise<OnboardingResult>;
}
