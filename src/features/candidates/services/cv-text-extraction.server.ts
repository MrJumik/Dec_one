import {
  collectPdfPageText,
  CV_LEGACY_DOC_ERROR,
  CV_PARSE_WARNING,
  getCvFileKind,
  MIN_TEXT_LENGTH_FOR_OCR,
  normalizeCvText,
  type ServerCvParseResult,
} from "@/features/candidates/services/cv-text-extraction.core";

interface MammothServerModule {
  extractRawText(input: { buffer: Buffer }): Promise<{
    value: string;
    messages: Array<{ type: string; message: string }>;
  }>;
}

export interface ExtractServerCvTextInput {
  bytes: Buffer;
  fileName: string;
  mimeType: string;
}

/**
 * Server-side counterpart of `extractCvText` for bridge uploads. Browser-only
 * OCR is intentionally skipped; text-layer PDFs, DOCX and TXT are supported.
 */
export async function extractServerCvText(
  input: ExtractServerCvTextInput
): Promise<ServerCvParseResult> {
  const kind = getCvFileKind(input.fileName, input.mimeType);

  if (kind === "doc") {
    throw new Error(CV_LEGACY_DOC_ERROR);
  }
  if (kind === "txt") {
    return { text: normalizeCvText(input.bytes.toString("utf8")), source: "txt", warnings: [] };
  }
  if (kind === "docx") {
    const mammothModule = await import("mammoth");
    const mammoth = mammothModule as unknown as MammothServerModule;
    const result = await mammoth.extractRawText({ buffer: input.bytes });
    const warnings = result.messages.some((message) => message.type === "warning")
      ? [CV_PARSE_WARNING.partialExtraction]
      : [];
    return { text: normalizeCvText(result.value), source: "docx", warnings };
  }
  if (kind !== "pdf") {
    throw new Error("cv-unsupported-file");
  }

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({
    data: new Uint8Array(input.bytes),
    useSystemFonts: true,
  });
  const pdf = await task.promise;

  try {
    const chunks: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      try {
        const content = await page.getTextContent();
        chunks.push(collectPdfPageText(content.items));
      } finally {
        page.cleanup();
      }
    }

    const text = normalizeCvText(chunks.join("\n\n"));
    const warnings = text.length < MIN_TEXT_LENGTH_FOR_OCR ? [CV_PARSE_WARNING.lowTextQuality] : [];
    return { text, source: "pdf", warnings, pageCount: pdf.numPages };
  } finally {
    await task.destroy();
  }
}
