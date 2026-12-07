import {
  collectPdfPageText,
  CV_LEGACY_DOC_ERROR,
  CV_PARSE_WARNING,
  getCvFileKind,
  MIN_TEXT_LENGTH_FOR_OCR,
  normalizeCvText,
} from "@/features/candidates/services/cv-text-extraction.core";
import type { CvParseResult } from "@/features/candidates/types/cv-import.types";

export { CV_LEGACY_DOC_ERROR, CV_PARSE_WARNING } from "@/features/candidates/services/cv-text-extraction.core";

const OCR_PAGE_LIMIT = 2;
const OCR_SCALE = 1.5;

interface MammothBrowserModule {
  extractRawText(input: { arrayBuffer: ArrayBuffer }): Promise<{
    value: string;
    messages: Array<{ type: string; message: string }>;
  }>;
}

async function extractDocxText(file: File): Promise<{ text: string; warnings: string[] }> {
  // The browser bundle does not ship declarations for this subpath.
  // @ts-expect-error - types are provided by MammothBrowserModule above.
  const mammothModule = await import("mammoth/mammoth.browser");
  const mammoth = mammothModule as MammothBrowserModule;
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  const warnings = result.messages.some((message) => message.type === "warning")
    ? [CV_PARSE_WARNING.partialExtraction]
    : [];

  return { text: normalizeCvText(result.value), warnings };
}

async function recognizePages(canvases: HTMLCanvasElement[]): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker(["eng", "ukr"]);

  try {
    const chunks: string[] = [];
    for (const canvas of canvases) {
      const result = await worker.recognize(canvas);
      chunks.push(result.data.text);
    }
    return normalizeCvText(chunks.join("\n\n"));
  } finally {
    await worker.terminate();
    for (const canvas of canvases) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

async function extractPdfText(
  file: File,
  allowOcr: boolean
): Promise<{ text: string; warnings: string[]; pageCount: number; source: "pdf" | "ocr" }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await loadingTask.promise;
  const warnings: string[] = [];

  try {
    const pageCount = pdf.numPages;
    const chunks: string[] = [];

    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      try {
        const content = await page.getTextContent();
        chunks.push(collectPdfPageText(content.items));
      } finally {
        page.cleanup();
      }
    }

    let text = normalizeCvText(chunks.join("\n\n"));

    if (text.length < MIN_TEXT_LENGTH_FOR_OCR && allowOcr && pageCount > 0) {
      const canvases: HTMLCanvasElement[] = [];
      try {
        for (
          let pageNumber = 1;
          pageNumber <= Math.min(pageCount, OCR_PAGE_LIMIT);
          pageNumber += 1
        ) {
          const page = await pdf.getPage(pageNumber);
          const viewport = page.getViewport({ scale: OCR_SCALE });
          const canvas = window.document.createElement("canvas");
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("cv-canvas-unavailable");
          }

          await page.render({ canvas, canvasContext: context, viewport }).promise;
          canvases.push(canvas);
          page.cleanup();
        }
        const ocrText = await recognizePages(canvases);
        if (ocrText) {
          text = ocrText;
          return { text, warnings, pageCount, source: "ocr" };
        }
      } catch {
        warnings.push(CV_PARSE_WARNING.ocrFailed);
      }
    }

    if (text.length < MIN_TEXT_LENGTH_FOR_OCR) {
      warnings.push(CV_PARSE_WARNING.lowTextQuality);
    }

    return { text, warnings, pageCount, source: "pdf" };
  } finally {
    await loadingTask.destroy();
  }
}

/**
 * Client-only, deterministic CV text extraction. Parser modules are loaded on
 * demand so they never end up in the initial bundle or a server render path.
 */
export async function extractCvText(
  file: File,
  options?: { allowOcr?: boolean }
): Promise<CvParseResult> {
  if (typeof window === "undefined") {
    throw new Error("cv-text-extraction is client-only");
  }

  const kind = getCvFileKind(file.name, file.type);

  if (kind === "doc") {
    throw new Error(CV_LEGACY_DOC_ERROR);
  }

  if (kind === "txt") {
    return { text: normalizeCvText(await file.text()), source: "txt", warnings: [] };
  }

  if (kind === "docx") {
    const { text, warnings } = await extractDocxText(file);
    return { text, source: "docx", warnings };
  }

  if (kind === "pdf") {
    const result = await extractPdfText(file, options?.allowOcr ?? false);
    return result;
  }

  throw new Error("cv-unsupported-file");
}
