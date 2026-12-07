import type { CvSource } from "@/features/candidates/types/cv-import.types";

/** Stable identifiers the UI maps to localized messages. */
export const CV_PARSE_WARNING = {
  partialExtraction: "partialExtraction",
  lowTextQuality: "lowTextQuality",
  ocrFailed: "ocrFailed",
} as const;

export const CV_LEGACY_DOC_ERROR = "legacy-doc-unsupported";

export const MIN_TEXT_LENGTH_FOR_OCR = 100;

export type CvFileKind = "pdf" | "docx" | "txt" | "doc";

/** Identifies a supported CV format from its name and declared MIME type. */
export function getCvFileKind(fileName: string, mimeType?: string): CvFileKind | null {
  const extension = fileName.toLowerCase().split(".").at(-1) ?? "";
  if (extension === "pdf" || mimeType === "application/pdf") return "pdf";
  if (extension === "txt" || mimeType === "text/plain") return "txt";
  if (extension === "doc" || mimeType === "application/msword") return "doc";
  if (
    extension === "docx" ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  return null;
}

export function normalizeCvText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Restores visual lines from pdfjs items using their text baseline. */
export function collectPdfPageText(items: readonly unknown[]): string {
  const lines: string[] = [];
  let currentY: number | null = null;
  let currentLine: string[] = [];

  const flushLine = (): void => {
    const line = currentLine.join(" ").replace(/\s+/g, " ").trim();
    if (line) lines.push(line);
    currentLine = [];
  };

  for (const item of items) {
    if (!item || typeof item !== "object" || !("str" in item) || typeof item.str !== "string") {
      continue;
    }
    if (!item.str.trim()) continue;

    const y =
      "transform" in item &&
      Array.isArray(item.transform) &&
      typeof item.transform[5] === "number"
        ? Math.round(item.transform[5])
        : null;

    if (y !== null && currentY !== null && Math.abs(y - currentY) > 3) {
      flushLine();
    }

    currentY = y;
    currentLine.push(item.str);
  }

  flushLine();
  return lines.join("\n");
}

export interface ServerCvParseResult {
  text: string;
  source: CvSource;
  warnings: string[];
  pageCount?: number;
}
