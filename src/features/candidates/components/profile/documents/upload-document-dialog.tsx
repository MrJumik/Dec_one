"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  CANDIDATE_DOCUMENT_TYPES,
} from "@/features/candidates/constants/candidate-documents.constants";
import type { CandidateDocumentType } from "@/features/candidates/types/candidate.types";
import {
  allowsMultipleDocumentFiles,
  createCompressedPassportFile,
  detectReservePlusDocument,
  getDocumentAccept,
  getDocumentInputHintKey,
  isAcceptedDocumentFile,
  isDocumentFileTooLarge,
  isPassportPhotoSourceTooLarge,
  MAX_PASSPORT_PHOTOS,
} from "@/features/candidates/utils/candidate-document-utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface UploadDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "upload" | "replace";
  lockedType?: CandidateDocumentType;
  excludeTypes?: CandidateDocumentType[];
  uploadedBy: string;
  onSubmit: (input: {
    type: CandidateDocumentType;
    file: File;
    notes?: string;
  }) => Promise<void>;
}

function UploadDocumentDialog({
  open,
  onOpenChange,
  mode,
  lockedType,
  excludeTypes = [],
  uploadedBy,
  onSubmit,
}: UploadDocumentDialogProps) {
  const t = useTranslations("candidates.documents.upload");
  const tTypes = useTranslations("candidates.documents.types");
  const tActions = useTranslations("common.actions");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [documentType, setDocumentType] = useState<CandidateDocumentType | null>(
    lockedType ?? null
  );
  const [files, setFiles] = useState<File[]>([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setDocumentType(lockedType ?? null);
    setFiles([]);
    setNotes("");
    setError(null);
    setIsSubmitting(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [lockedType, open]);

  const availableTypes = CANDIDATE_DOCUMENT_TYPES.filter(
    (type) =>
      type === lockedType ||
      (mode === "upload" ? !excludeTypes.includes(type) : true)
  );

  const isTypeStep = !lockedType && documentType === null;
  const allowsMultiple = documentType ? allowsMultipleDocumentFiles(documentType) : false;

  const validateFile = (file: File): string | null => {
    if (!documentType) return null;

    if (!isAcceptedDocumentFile(file, documentType)) {
      if (documentType === "passport") return t("errors.invalidPassportType");
      if (documentType === "tax_number") return t("errors.invalidTaxNumberType");
      if (documentType === "reserve_plus") return t("errors.invalidReservePlusType");
      return t(documentType === "cv" ? "errors.invalidCvType" : "errors.invalidType");
    }

    if (documentType === "passport") {
      return isPassportPhotoSourceTooLarge(file) ? t("errors.photoTooLarge") : null;
    }

    return isDocumentFileTooLarge(file) ? t("errors.tooLarge") : null;
  };

  const handleFilesChange = (selectedFiles: File[]) => {
    if (!documentType || selectedFiles.length === 0) {
      setFiles([]);
      return;
    }

    const first = selectedFiles[0];
    if (!lockedType && detectReservePlusDocument(first) && documentType !== "reserve_plus") {
      setDocumentType("reserve_plus");
      setFiles([first]);
      setError(null);
      return;
    }

    const limited = allowsMultiple ? selectedFiles.slice(0, MAX_PASSPORT_PHOTOS) : selectedFiles.slice(0, 1);
    if (selectedFiles.length > limited.length) {
      setError(t("errors.tooManyPhotos", { count: MAX_PASSPORT_PHOTOS }));
      setFiles([]);
      return;
    }

    setError(null);

    for (const file of limited) {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        setFiles([]);
        return;
      }
    }

    setFiles(limited);
  };

  const handleSelectType = (type: CandidateDocumentType) => {
    setDocumentType(type);
    setFiles([]);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if (!documentType) {
      setError(t("errors.fileRequired"));
      return;
    }

    if (files.length === 0) {
      setError(t("errors.fileRequired"));
      return;
    }

    setIsSubmitting(true);
    try {
      let file = files[0];

      if (documentType === "passport") {
        try {
          file = await createCompressedPassportFile(files);
        } catch {
          setError(t("errors.compressionFailed"));
          return;
        }

        if (isDocumentFileTooLarge(file)) {
          setError(t("errors.compressionFailed"));
          return;
        }
      }

      await onSubmit({
        type: documentType,
        file,
        notes: notes.trim() || undefined,
      });
      onOpenChange(false);
    } catch {
      setError(t("errors.uploadFailed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const filePlaceholder = !documentType
    ? t("filePlaceholder")
    : documentType === "passport"
      ? t("filePlaceholderPassport")
      : documentType === "tax_number"
        ? t("filePlaceholderTaxNumber")
        : documentType === "reserve_plus"
          ? t("filePlaceholderReservePlus")
          : t("filePlaceholder");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "replace" ? t("replaceTitle") : t("title")}
          </DialogTitle>
          <DialogDescription>
            {mode === "replace"
              ? t("replaceDescription")
              : isTypeStep
                ? t("chooseTypeDescription")
                : t("description")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isTypeStep ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-foreground">{t("chooseType")}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {availableTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleSelectType(type)}
                    className={cn(
                      "rounded-xl border border-border/80 bg-muted/20 px-3 py-2.5 text-left text-sm font-medium text-foreground transition-colors",
                      "hover:border-primary/40 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    )}
                  >
                    {tTypes(type)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/15 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{t("documentType")}</p>
                  <p className="truncate text-sm font-medium text-foreground">
                    {documentType ? tTypes(documentType) : ""}
                  </p>
                </div>
                {!lockedType ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 shrink-0 gap-1 rounded-lg px-2.5 text-xs"
                    disabled={isSubmitting}
                    onClick={() => {
                      setDocumentType(null);
                      setFiles([]);
                      setError(null);
                    }}
                  >
                    <ChevronLeftIcon className="size-3.5" aria-hidden />
                    {t("changeType")}
                  </Button>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label>{t("file")}</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={documentType ? getDocumentAccept(documentType) : undefined}
                  multiple={allowsMultiple}
                  className="hidden"
                  onChange={(event) => {
                    handleFilesChange(Array.from(event.target.files ?? []));
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-3 text-left transition-colors",
                    "hover:border-primary/40 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {files.length === 0
                        ? filePlaceholder
                        : files.length === 1
                          ? files[0].name
                          : t("selectedFiles", { count: files.length })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t(documentType ? getDocumentInputHintKey(documentType) : "fileHint")}
                    </p>
                  </div>
                  <UploadIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="document-notes">{t("notes")}</Label>
                <Textarea
                  id="document-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder={t("notesPlaceholder")}
                  className="min-h-20 rounded-xl"
                  disabled={isSubmitting}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                {t("uploadedByHint", { name: uploadedBy })}
              </p>
            </>
          )}

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-xl"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            {tActions("cancel")}
          </Button>
          {!isTypeStep ? (
            <Button
              className="rounded-xl"
              disabled={isSubmitting}
              onClick={() => void handleSubmit()}
            >
              {isSubmitting ? <Spinner size="sm" className="text-current" /> : t("submit")}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { UploadDocumentDialog };
