import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import type { CandidateDocument } from "@/features/candidates/types/candidate.types";
import { apiError } from "@/lib/local-db/api-helpers";
import {
  saveCandidateFile,
  saveCandidateFileFromDataUrl,
} from "@/lib/local-db/candidate-file-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireApiPermission("edit_candidates");
  if (!auth.ok) return auth.response;

  try {
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return apiError("invalid_file", "A file is required.", 400);
      }

      const bytes = Buffer.from(await file.arrayBuffer());
      const saved = saveCandidateFile({
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        bytes,
      });

      const document: CandidateDocument = {
        id: randomUUID(),
        type: String(form.get("type") ?? "other") as CandidateDocument["type"],
        label: String(form.get("label") ?? "Document"),
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        filePath: saved.filePath,
        uploadedAt: new Date().toISOString().slice(0, 10),
        uploadedBy: String(form.get("uploadedBy") ?? auth.principal.actorName),
        notes: String(form.get("notes") ?? "") || undefined,
        verificationStatus: "verified",
      };

      return NextResponse.json({ data: document }, { status: 201 });
    }

    const body = (await request.json()) as { document?: CandidateDocument };
    const document = body?.document;
    if (!document?.fileDataUrl) {
      return apiError("invalid_file", "A file data URL is required.", 400);
    }

    const saved = saveCandidateFileFromDataUrl({
      fileName: document.fileName,
      mimeType: document.mimeType,
      dataUrl: document.fileDataUrl,
    });

    const persisted: CandidateDocument = {
      ...document,
      fileDataUrl: undefined,
      filePath: saved.filePath,
    };

    return NextResponse.json({ data: persisted }, { status: 201 });
  } catch (error) {
    return apiError(
      "file_upload_failed",
      error instanceof Error ? error.message : "Could not save the uploaded file.",
      400
    );
  }
}
