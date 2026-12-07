import { DEFAULT_CANDIDATE_FIELD_DEFINITIONS } from "@/features/candidate-fields/constants/default-candidate-fields";
import { extractServerCvText } from "@/features/candidates/services/cv-text-extraction.server";
import type { ServerCvParseResult } from "@/features/candidates/services/cv-text-extraction.core";
import type { CvExtractionResult } from "@/features/candidates/types/cv-import.types";
import { createDocumentId } from "@/features/candidates/utils/candidate-document-utils";
import { extractCandidateFieldsFromText } from "@/features/candidates/utils/extract-cv-fields";
import type { CandidateDocument } from "@/features/candidates/types/candidate.types";
import { decodeResumeDataUrl, type ResumeMimeType } from "@/lib/urls/resume-data-url";
import { saveCandidateFile } from "@/lib/local-db/candidate-file-store";

export interface BridgeResumeFileInput {
  fileName: string;
  mimeType: ResumeMimeType;
  dataUrl: string;
}

export interface BridgeResumeResult {
  document: CandidateDocument;
  parse?: ServerCvParseResult;
  extraction?: CvExtractionResult;
}

/**
 * Persists a bridge-downloaded CV and screens it with the same deterministic
 * parser used by the candidate profile UI. Parsing is best-effort: a corrupt
 * or text-less file is still attached to the candidate.
 */
export async function persistBridgeResumeFile(input: {
  file: BridgeResumeFileInput;
  base: string;
  recruiter: string;
}): Promise<BridgeResumeResult> {
  const decoded = decodeResumeDataUrl(input.file.dataUrl, input.file.mimeType);
  if (!decoded) {
    throw new Error("Invalid bridge resume data URL.");
  }

  const saved = saveCandidateFile({
    fileName: input.file.fileName,
    mimeType: decoded.mimeType,
    bytes: decoded.bytes,
  });

  let parse: ServerCvParseResult | undefined;
  let extraction: CvExtractionResult | undefined;

  try {
    parse = await extractServerCvText({
      bytes: decoded.bytes,
      fileName: input.file.fileName,
      mimeType: decoded.mimeType,
    });
    if (parse.text) {
      extraction = extractCandidateFieldsFromText(
        parse.text,
        DEFAULT_CANDIDATE_FIELD_DEFINITIONS,
        input.base,
        input.recruiter
      );
    }
  } catch {
    // The document remains attached even when screening is not possible.
  }

  return {
    document: {
      id: createDocumentId(),
      type: "cv",
      label: "CV",
      fileName: input.file.fileName,
      mimeType: decoded.mimeType,
      filePath: saved.filePath,
      uploadedAt: new Date().toISOString().slice(0, 10),
      uploadedBy: input.recruiter,
      notes: extraction
        ? "Attached and screened by DEC ONE Bridge."
        : "Attached by DEC ONE Bridge. Screening unavailable.",
      verificationStatus: "verified",
    },
    ...(parse ? { parse } : {}),
    ...(extraction ? { extraction } : {}),
  };
}
