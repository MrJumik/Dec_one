"use client";

import { format, parseISO } from "date-fns";
import { DownloadIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { CandidateDocument } from "@/features/candidates/types/candidate.types";
import {
  downloadCandidateDocument,
  isImageDocument,
  isPdfDocument,
  isSafeDocumentUrl,
} from "@/features/candidates/utils/candidate-document-utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface DocumentPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: CandidateDocument | null;
  candidateName: string;
}

function DocumentPreviewDialog({
  open,
  onOpenChange,
  document,
  candidateName,
}: DocumentPreviewDialogProps) {
  const t = useTranslations("candidates.documents.preview");
  const tActions = useTranslations("common.actions");

  if (!document) {
    return null;
  }

  const isPdf = isPdfDocument(document);
  const isImage = isImageDocument(document);
  const source = document.fileDataUrl ?? document.filePath;
  const previewSrc = source && isSafeDocumentUrl(source) ? source : null;

  const handleDownload = () => {
    downloadCandidateDocument(document, candidateName);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border/60 px-6 py-4 text-left">
          <DialogTitle>{document.label}</DialogTitle>
          <div className="space-y-1 pt-1 text-sm text-muted-foreground">
            <p>{document.fileName}</p>
            <p>
              {t("uploadedOn", {
                date: format(parseISO(`${document.uploadedAt}T12:00:00`), "MMM d, yyyy"),
              })}
            </p>
            <p>{t("uploadedBy", { name: document.uploadedBy })}</p>
            {document.notes ? <p>{t("notes", { text: document.notes })}</p> : null}
          </div>
        </DialogHeader>

        <div className="min-h-[320px] flex-1 overflow-auto bg-muted/20 p-4">
          {previewSrc && isPdf ? (
            <iframe
              title={document.fileName}
              src={previewSrc}
              className="h-[min(60vh,520px)] w-full rounded-xl border border-border/60 bg-white"
            />
          ) : null}

          {previewSrc && isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewSrc}
              alt={document.fileName}
              className="mx-auto max-h-[min(60vh,520px)] max-w-full rounded-xl border border-border/60 object-contain"
            />
          ) : null}

          {!previewSrc ? (
            <div className="flex h-[min(40vh,360px)] items-center justify-center rounded-xl border border-dashed border-border/80 bg-card/40 p-6 text-center">
              <p className="max-w-sm text-sm text-muted-foreground">{t("legacyPlaceholder")}</p>
            </div>
          ) : null}

          {previewSrc && !isPdf && !isImage ? (
            <div
              className={cn(
                "flex h-[min(40vh,360px)] items-center justify-center rounded-xl border border-dashed border-border/80 bg-card/40 p-6 text-center"
              )}
            >
              <p className="max-w-sm text-sm text-muted-foreground">{t("unsupportedPreview")}</p>
            </div>
          ) : null}
        </div>

        <DialogFooter className="border-t border-border/60 px-6 py-4">
          <Button variant="outline" className="rounded-xl" onClick={() => onOpenChange(false)}>
            {tActions("close")}
          </Button>
          <Button className="rounded-xl gap-2" onClick={handleDownload}>
            <DownloadIcon className="size-4" aria-hidden />
            {t("download")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { DocumentPreviewDialog };
