import type { CandidateDocumentType } from "@/features/candidates/types/candidate.types";

export const CANDIDATE_DOCUMENT_TYPES: CandidateDocumentType[] = [
  "cv",
  "passport",
  "tax_number",
  "reserve_plus",
  "military_id",
  "certificate",
  "other",
];

export const REQUIRED_CANDIDATE_DOCUMENT_TYPES: CandidateDocumentType[] = [
  "cv",
  "passport",
  "tax_number",
  "reserve_plus",
];

export const MAX_DOCUMENT_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export const ACCEPTED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const ACCEPTED_DOCUMENT_EXTENSIONS = ".pdf,.jpg,.jpeg,.png,.webp,.gif";

export const ACCEPTED_CV_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
] as const;

export const ACCEPTED_CV_EXTENSIONS = ".pdf,.docx,.txt";
