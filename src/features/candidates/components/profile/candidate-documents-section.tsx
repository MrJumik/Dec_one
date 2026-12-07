"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ConfirmationModal } from "@/components/shared/confirmation-modal";
import { DocumentPreviewDialog } from "@/features/candidates/components/profile/documents/document-preview-dialog";
import { DocumentStatusBadge } from "@/features/candidates/components/profile/documents/document-status-badge";
import { UploadDocumentDialog } from "@/features/candidates/components/profile/documents/upload-document-dialog";
import {
  CANDIDATE_DOCUMENT_TYPES,
  REQUIRED_CANDIDATE_DOCUMENT_TYPES,
} from "@/features/candidates/constants/candidate-documents.constants";
import { useCandidateFieldsStore } from "@/features/candidate-fields/stores/candidate-fields.store";
import { useCandidateDocuments } from "@/features/candidates/hooks/use-candidate-documents";
import { extractCvText } from "@/features/candidates/services/cv-text-extraction.service";
import type { CandidateDocument } from "@/features/candidates/types/candidate.types";
import { extractCandidateFieldsFromText } from "@/features/candidates/utils/extract-cv-fields";
import {
  buildReservePlusExtractionResult,
  extractReservePlusFieldsFromText,
} from "@/features/candidates/utils/extract-reserve-plus-fields";
import { mergeCvFieldsIntoCandidate } from "@/features/candidates/utils/merge-cv-fields-into-candidate";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import {
  detectReservePlusDocument,
  downloadCandidateDocument,
  formatDocumentUploadDate,
  getDocumentSlotStatus,
  getRequiredDocumentStatuses,
} from "@/features/candidates/utils/candidate-document-utils";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";

interface CandidateDocumentsSectionProps {
  candidateId: string;
  candidateName: string;
  className?: string;
}

function CandidateDocumentsSection({
  candidateId,
  candidateName,
  className,
}: CandidateDocumentsSectionProps) {
  const t = useTranslations("candidates.documents");
  const tTypes = useTranslations("candidates.documents.types");
  const tActions = useTranslations("common.actions");
  const tAria = useTranslations("common.aria");

  const { candidate, documents, actor, upload, replace, remove } =
    useCandidateDocuments(candidateId);
  const fields = useCandidateFieldsStore((state) => state.fields);
  const { updateCandidate } = useWorkflowActions();

  const [uploadOpen, setUploadOpen] = useState(false);
  const [replaceDocument, setReplaceDocument] = useState<CandidateDocument | null>(null);
  const [previewDocument, setPreviewDocument] = useState<CandidateDocument | null>(null);
  const [deleteDocument, setDeleteDocument] = useState<CandidateDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const screenCv = useCallback(
    async (file: File) => {
      if (!candidate) return;

      try {
        const parsed = await extractCvText(file, { allowOcr: true });
        if (!parsed.text.trim()) {
          toast.info(t("toast.cvNoText"));
          return;
        }

        const extraction = extractCandidateFieldsFromText(
          parsed.text,
          fields,
          candidate.base
        );
        const { patch, changed } = mergeCvFieldsIntoCandidate(candidate, extraction);
        if (!changed) {
          toast.info(t("toast.cvNoChanges"));
          return;
        }

        await updateCandidate(candidateId, patch);
        toast.success(t("toast.cvEnriched"));
      } catch {
        toast.error(t("toast.cvParseFailed"));
      }
    },
    [candidate, candidateId, fields, t, updateCandidate]
  );

  const screenReservePlus = useCallback(
    async (file: File) => {
      if (!candidate) return;

      try {
        const parsed = await extractCvText(file, { allowOcr: true });
        if (!parsed.text.trim()) {
          toast.info(t("toast.reserveNoText"));
          return;
        }

        const extraction = extractReservePlusFieldsFromText(parsed.text);
        const result = buildReservePlusExtractionResult(extraction);
        if (result.matched.length === 0) {
          toast.info(t("toast.reserveNoChanges"));
          return;
        }

        const { patch, changed } = mergeCvFieldsIntoCandidate(candidate, result);
        if (!changed) {
          toast.info(t("toast.reserveNoChanges"));
          return;
        }

        await updateCandidate(candidateId, patch);
        toast.success(t("toast.reserveEnriched"));
      } catch {
        toast.error(t("toast.reserveParseFailed"));
      }
    },
    [candidate, candidateId, t, updateCandidate]
  );

  const requiredStatuses = useMemo(() => getRequiredDocumentStatuses(documents), [documents]);

  const usedTypes = useMemo(
    () => documents.map((document) => document.type),
    [documents]
  );

  const canUploadMore = useMemo(
    () => CANDIDATE_DOCUMENT_TYPES.some((type) => !usedTypes.includes(type)),
    [usedTypes]
  );

  const handleUpload = async (input: {
    type: Parameters<typeof upload>[0]["type"];
    file: File;
    notes?: string;
  }) => {
    const type =
      input.type === "reserve_plus" || detectReservePlusDocument(input.file)
        ? "reserve_plus"
        : input.type;
    const label = tTypes(type);
    const result = await upload(
      {
        type,
        file: input.file,
        notes: input.notes,
        uploadedBy: actor.userName,
        verificationStatus: type === "military_id" ? "pending" : "verified",
      },
      label
    );

    if (!result) {
      throw new Error("Upload failed");
    }

    if (type === "cv") {
      await screenCv(input.file);
    } else if (type === "reserve_plus") {
      await screenReservePlus(input.file);
    }

    toast.success(t("toast.uploaded", { label }));
  };

  const handleReplace = async (input: {
    type: Parameters<typeof upload>[0]["type"];
    file: File;
    notes?: string;
  }) => {
    if (!replaceDocument) {
      return;
    }

    const result = await replace({
      documentId: replaceDocument.id,
      file: input.file,
      notes: input.notes,
      uploadedBy: actor.userName,
    });

    if (!result) {
      throw new Error("Replace failed");
    }

    if (input.type === "cv") {
      await screenCv(input.file);
    } else if (input.type === "reserve_plus") {
      await screenReservePlus(input.file);
    }

    toast.success(t("toast.replaced", { label: result.label }));
    setReplaceDocument(null);
  };

  const handleDeleteConfirm = () => {
    if (!deleteDocument) {
      return;
    }

    setIsDeleting(true);
    const deleted = remove(deleteDocument.id);
    setIsDeleting(false);

    if (!deleted) {
      toast.error(t("toast.deleteFailed"));
      return;
    }

    toast.success(t("toast.deleted", { label: deleted.label }));
    setDeleteDocument(null);
  };

  const handleDownload = (document: CandidateDocument) => {
    downloadCandidateDocument(document, candidateName);
    toast.success(t("downloaded", { label: document.label }));
  };

  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-foreground">{t("required.title")}</p>
          <p className="text-xs text-muted-foreground">{t("required.description")}</p>
        </div>
        <Button
          className="rounded-xl gap-2"
          size="sm"
          disabled={!canUploadMore}
          onClick={() => setUploadOpen(true)}
        >
          <PlusIcon className="size-4" aria-hidden />
          {t("upload.submit")}
        </Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {requiredStatuses.map(({ type, status }) => (
          <div
            key={type}
            className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/15 px-3 py-2.5"
          >
            <span className="text-sm font-medium text-foreground">{tTypes(type)}</span>
            <DocumentStatusBadge status={status} />
          </div>
        ))}
      </div>

      {documents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/80 bg-muted/10 px-6 py-10 text-center">
          <FileTextIcon className="mx-auto size-8 text-muted-foreground/70" aria-hidden />
          <p className="mt-3 text-sm font-medium text-foreground">{t("empty.title")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("empty.description")}</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {documents.map((document) => {
            const slotStatus = REQUIRED_CANDIDATE_DOCUMENT_TYPES.includes(document.type)
              ? getDocumentSlotStatus(document.type, documents)
              : null;

            return (
              <div
                key={document.id}
                className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card/40 p-3 transition-colors hover:border-border hover:bg-card/70"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/60">
                    <FileTextIcon className="size-4 text-muted-foreground" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-foreground">{document.label}</p>
                      {slotStatus ? <DocumentStatusBadge status={slotStatus} /> : null}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{document.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDocumentUploadDate(document.uploadedAt)} · {document.uploadedBy}
                    </p>
                    {document.notes ? (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{document.notes}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-lg px-2.5 text-xs"
                    onClick={() => setPreviewDocument(document)}
                  >
                    <EyeIcon className="size-3.5" aria-hidden />
                    {tActions("view")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-lg px-2.5 text-xs"
                    aria-label={tAria("downloadDocument", { label: document.label })}
                    onClick={() => handleDownload(document)}
                  >
                    <DownloadIcon className="size-3.5" aria-hidden />
                    {t("preview.download")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-lg px-2.5 text-xs"
                    onClick={() => setReplaceDocument(document)}
                  >
                    <RefreshCwIcon className="size-3.5" aria-hidden />
                    {t("actions.replace")}
                  </Button>
                  <IconButton
                    variant="ghost"
                    size="sm"
                    aria-label={t("actions.deleteAria", { label: document.label })}
                    className="size-8 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setDeleteDocument(document)}
                  >
                    <Trash2Icon className="size-3.5" />
                  </IconButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <UploadDocumentDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        mode="upload"
        excludeTypes={usedTypes}
        uploadedBy={actor.userName}
        onSubmit={handleUpload}
      />

      <UploadDocumentDialog
        open={Boolean(replaceDocument)}
        onOpenChange={(open) => {
          if (!open) {
            setReplaceDocument(null);
          }
        }}
        mode="replace"
        lockedType={replaceDocument?.type}
        uploadedBy={actor.userName}
        onSubmit={handleReplace}
      />

      <DocumentPreviewDialog
        open={Boolean(previewDocument)}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewDocument(null);
          }
        }}
        document={previewDocument}
        candidateName={candidateName}
      />

      <ConfirmationModal
        open={Boolean(deleteDocument)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteDocument(null);
          }
        }}
        title={t("delete.title")}
        description={t("delete.description", { label: deleteDocument?.label ?? "" })}
        confirmLabel={t("delete.confirm")}
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

export { CandidateDocumentsSection };
