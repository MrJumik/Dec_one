export interface GoogleSheetsTestResponse {
  success: boolean;
  spreadsheetTitle?: string;
  sheetName?: string;
  totalRows?: number;
  firstFiveRows?: string[][];
  error?: string;
}

export interface GoogleSheetsImportRow {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  appliedPosition: string;
  submissionDate: string;
  birthDate: string;
  resumeUrl: string;
  questionnaire: Record<string, string>;
  isNew: true;
}

export type GoogleSheetsPreviewRowStatus =
  | "new"
  | "duplicate"
  | "imported"
  | "failed";

export interface GoogleSheetsPreviewCandidate {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  appliedPosition: string;
  submissionDate: string;
  birthDate: string;
  resumeUrl: string;
  questionnaire: Record<string, string>;
  isNew: boolean;
  importStatus: GoogleSheetsPreviewRowStatus;
  duplicateApplicationId?: string;
  duplicateCandidateId?: string;
  duplicateMatchedBy?: "phone" | "email" | "name_birth_date";
  importedApplicationId?: string;
  importedCandidateId?: string;
  error?: string;
}

export interface GoogleSheetsPreviewResponse {
  success: boolean;
  spreadsheetTitle?: string;
  sheetName?: string;
  totalRows?: number;
  candidates?: GoogleSheetsPreviewCandidate[];
  error?: string;
}
