import type { CandidateFieldFormValues } from "@/features/candidate-fields/types/candidate-fields.types";

export type CvSource = "pdf" | "docx" | "txt" | "ocr";

export interface CvParseResult {
  text: string;
  source: CvSource;
  warnings: string[];
  pageCount?: number;
}

export interface CvExtractionResult {
  values: CandidateFieldFormValues;
  matched: string[];
  unmatched: string[];
}
