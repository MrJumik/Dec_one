import type { Role } from "@/features/auth/types/auth.types";

export type CandidatePoolStatus = "new" | "assigned" | "reserve_plus";

export interface CandidateOwner {
  id: string;
  name: string;
  email: string;
  role?: Role;
  initials?: string;
  avatarColor?: string;
  assignedAt?: string;
}

export interface CandidateImportMeta {
  birthDate?: string;
  resumeUrl?: string;
  importedAt: string;
  createdFrom: string;
  questionnaire: Record<string, string>;
  poolStatus: CandidatePoolStatus;
  owner: CandidateOwner | null;
}

export type ImportDuplicateMatchField = "phone" | "email" | "name_birth_date";

export interface ImportDuplicateMatch {
  candidateId: string;
  matchedBy: ImportDuplicateMatchField;
  fullName: string;
}

export interface GoogleSheetsImportRowResult {
  rowId: string;
  status: "imported" | "duplicate" | "failed" | "skipped";
  applicationId?: string;
  candidateId?: string;
  duplicateApplicationId?: string;
  duplicateCandidateId?: string;
  matchedBy?: ImportDuplicateMatchField;
  error?: string;
}

export interface GoogleSheetsImportSummary {
  imported: number;
  duplicates: number;
  failed: number;
  skipped: number;
}

export interface GoogleSheetsImportResponse {
  success: boolean;
  summary: GoogleSheetsImportSummary;
  results: GoogleSheetsImportRowResult[];
  error?: string;
  debug?:
    | import("@/features/integrations/services/google-sheets-import.diagnostics").GoogleSheetsImportDebugInfo
    | Record<string, unknown>;
}
