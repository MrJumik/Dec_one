"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FileTextIcon, UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/features/auth/context/authentication-context";
import {
  DynamicCandidateForm,
  type CandidateFormSubmitOptions,
} from "@/features/candidate-fields/components/dynamic-candidate-form";
import { useCandidateFieldsStore } from "@/features/candidate-fields/stores/candidate-fields.store";
import type { CandidateFieldFormValues } from "@/features/candidate-fields/types/candidate-fields.types";
import {
  CREATE_CANDIDATE_FIELD_KEYS,
  CREATE_CANDIDATE_READ_ONLY_FIELD_KEYS,
} from "@/features/candidates/constants/create-candidate-form";
import { useActiveBase } from "@/features/candidates/hooks/use-active-base";
import {
  CV_LEGACY_DOC_ERROR,
  extractCvText,
} from "@/features/candidates/services/cv-text-extraction.service";
import type { CandidateDocument } from "@/features/candidates/types/candidate.types";
import {
  createResumeDocumentFromFile,
  validateResumeFile,
} from "@/features/candidates/utils/candidate-document-utils";
import { extractCandidateFieldsFromText } from "@/features/candidates/utils/extract-cv-fields";
import { useSelectableVacancies } from "@/features/candidates/hooks/use-selectable-vacancies";

type CvReaderStage = "idle" | "parsing" | "ocr" | "review";

const OCR_PROGRESS_DELAY_MS = 900;

interface CvReaderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    values: CandidateFieldFormValues,
    resume?: CandidateDocument,
    options?: CandidateFormSubmitOptions
  ) => Promise<void> | void;
}

function CvReaderDialog({ open, onOpenChange, onSubmit }: CvReaderDialogProps) {
  const tCv = useTranslations("candidates.cvReader");
  const tCreate = useTranslations("candidates.createForm");
  const tActions = useTranslations("common.actions");
  const { user } = useAuth();
  const { activeBaseId } = useActiveBase();
  const positions = useSelectableVacancies();
  const fields = useCandidateFieldsStore((state) => state.fields);

  const [stage, setStage] = useState<CvReaderStage>("idle");
  const [fileIdentity, setFileIdentity] = useState("");
  const [initialValues, setInitialValues] = useState<CandidateFieldFormValues>({});
  const [resumeDocument, setResumeDocument] = useState<CandidateDocument | null>(null);
  const submissionFailed = useRef(false);
  const ocrTimerRef = useRef<number | null>(null);

  const defaults = useMemo(
    () => ({
      base: activeBaseId ?? undefined,
      fullNameEnSource: "auto" as const,
      position: positions[0]?.id,
    }),
    [activeBaseId, positions]
  );

  const optionLabels = useMemo(
    () => ({
      position: (value: string) =>
        positions.find((position) => position.id === value)?.name ?? value,
    }),
    [positions]
  );
  const labelOverrides = useMemo(
    () => ({ notes: tCreate("comment"), position: tCreate("vacancy") }),
    [tCreate]
  );

  const clearOcrTimer = useCallback(() => {
    if (ocrTimerRef.current !== null) {
      window.clearTimeout(ocrTimerRef.current);
      ocrTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearOcrTimer(), [clearOcrTimer]);

  useEffect(() => {
    if (open) return;

    clearOcrTimer();
    setStage("idle");
    setFileIdentity("");
    setInitialValues({});
    setResumeDocument(null);
    submissionFailed.current = false;
  }, [open, clearOcrTimer]);

  const handleFileChange = async (file: File | undefined): Promise<void> => {
    if (!file) return;

    const validation = validateResumeFile(file);
    if (!validation.ok) {
      toast.error(tCv(validation.messageKey));
      return;
    }

    clearOcrTimer();
    setFileIdentity(`${file.name}:${file.size}:${file.lastModified}`);
    setInitialValues({});
    setResumeDocument(null);
    setStage("parsing");

    if (file.name.toLowerCase().endsWith(".pdf")) {
      ocrTimerRef.current = window.setTimeout(() => setStage("ocr"), OCR_PROGRESS_DELAY_MS);
    }

    try {
      const parsed = await extractCvText(file, { allowOcr: true });
      const extraction = extractCandidateFieldsFromText(parsed.text, fields, defaults.base);
      const parsedPosition = String(extraction.values.position ?? "").trim().toLocaleLowerCase();
      const matchedPosition = positions.find(
        (position) => position.name.trim().toLocaleLowerCase() === parsedPosition
      );
      const { base: _extractedBase, ...extractedValues } = extraction.values;
      void _extractedBase;
      setResumeDocument(await createResumeDocumentFromFile(file, user?.fullName ?? "System"));
      setInitialValues({
        ...defaults,
        ...extractedValues,
        position: matchedPosition?.id ?? defaults.position ?? "",
      });
    } catch (error) {
      const isLegacyDoc = error instanceof Error && error.message === CV_LEGACY_DOC_ERROR;
      toast.error(tCv(isLegacyDoc ? "unsupportedType" : "parseFailed"));
      setInitialValues({ ...defaults });
    } finally {
      clearOcrTimer();
      setStage("review");
    }
  };

  const handleFormError = useCallback(() => {
    submissionFailed.current = true;
  }, []);

  const handleSubmit = async (
    values: CandidateFieldFormValues,
    options?: CandidateFormSubmitOptions
  ): Promise<void> => {
    submissionFailed.current = false;
    await onSubmit(values, resumeDocument ?? undefined, {
      ...options,
      createdFrom: options?.createdFrom ?? "cv_upload",
    });
    if (submissionFailed.current) return;

    onOpenChange(false);
  };

  const formKey = fileIdentity ? `cv-${fileIdentity}` : "cv-empty";
  const resumeBlock = resumeDocument ? (
    <div className="space-y-2 rounded-xl border border-border/60 bg-background/40 p-4">
      <p className="text-xs font-medium text-muted-foreground">{tCv("attachedFile")}</p>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
        <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <a
          href={resumeDocument.fileDataUrl ?? resumeDocument.filePath ?? "#"}
          download={resumeDocument.fileName}
          className="truncate text-sm text-primary hover:underline"
        >
          {resumeDocument.fileName}
        </a>
      </div>
    </div>
  ) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tCv("title")}</DialogTitle>
        </DialogHeader>

        {stage === "idle" ? (
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border bg-background/40 p-6 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <UploadIcon className="size-5 shrink-0" aria-hidden />
            <span>{tCv("select")}</span>
            <input
              type="file"
              className="sr-only"
              accept=".pdf,.docx,.txt"
              onChange={(event) => void handleFileChange(event.target.files?.[0])}
            />
          </label>
        ) : null}

        {stage === "parsing" || stage === "ocr" ? (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-background/40 p-6">
            <Spinner size="sm" />
            <p className="text-sm text-muted-foreground">
              {stage === "ocr" ? tCv("ocr") : tCv("parsing")}
            </p>
          </div>
        ) : null}

        {stage === "review" ? (
          <div className="space-y-5">
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  clearOcrTimer();
                  setStage("idle");
                }}
              >
                {tCv("select")}
              </Button>
            </div>

            <DynamicCandidateForm
              key={formKey}
              initialValues={initialValues}
              includeFieldKeys={[...CREATE_CANDIDATE_FIELD_KEYS]}
              submitLabel={tCv("confirm")}
              cancelLabel={tActions("cancel")}
              onCancel={() => onOpenChange(false)}
              onSubmit={handleSubmit}
              enablePhoneDuplicateCheck={false}
              fieldOptions={{ position: positions.map((position) => position.id) }}
              optionLabels={optionLabels}
              labelOverrides={labelOverrides}
              readOnlyFieldKeys={[...CREATE_CANDIDATE_READ_ONLY_FIELD_KEYS]}
              onError={handleFormError}
              hideRequiredMark
              hideDescriptions
              beforeActions={resumeBlock}
            />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export { CvReaderDialog };
