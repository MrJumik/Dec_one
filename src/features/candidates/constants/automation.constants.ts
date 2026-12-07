import type { CandidateAutomationState } from "@/features/candidates/types/automation.types";

export const SECURITY_BOARD_OPTIONS = [
  "Security Board — UA",
  "Security Board — EU",
  "Security Board — Global",
] as const;

export const ONBOARDING_SUBTASK_LABELS = {
  equipment: "Equipment",
  corporateAccounts: "Corporate Accounts",
  documents: "Documents",
  nda: "NDA",
  training: "Training",
} as const;

export const DEFAULT_AUTOMATION_STATE: CandidateAutomationState = {
  securityCheck: { status: "pending" },
  onboarding: { status: "pending" },
  cleverStaff: { exported: false },
  googleDrive: { connected: true },
};
