"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FileTextIcon, PaperclipIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DynamicCandidateForm,
  type CandidateFormSubmitOptions,
} from "@/features/candidate-fields/components/dynamic-candidate-form";
import type { CandidateFieldFormValues } from "@/features/candidate-fields/types/candidate-fields.types";
import { useAuth } from "@/features/auth/context/authentication-context";
import {
  CREATE_CANDIDATE_FIELD_KEYS,
  CREATE_CANDIDATE_READ_ONLY_FIELD_KEYS,
} from "@/features/candidates/constants/create-candidate-form";
import { useSelectableVacancies } from "@/features/candidates/hooks/use-selectable-vacancies";
import type { CandidateDocument } from "@/features/candidates/types/candidate.types";
import {
  createResumeDocumentFromFile,
  validateResumeFile,
} from "@/features/candidates/utils/candidate-document-utils";

interface CandidateDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    values: CandidateFieldFormValues,
    resume?: CandidateDocument,
    options?: CandidateFormSubmitOptions
  ) => Promise<void> | void;
}

function CandidateDrawer({ open, onOpenChange, onSubmit }: CandidateDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const { user } = useAuth();
  const t = useTranslations("candidates");
  const tCreate = useTranslations("candidates.createForm");
  const tDrawer = useTranslations("candidates.drawer");
  const tActions = useTranslations("common.actions");
  const positions = useSelectableVacancies();
  const [resume, setResume] = useState<CandidateDocument | null>(null);
  const submissionFailed = useRef(false);

  const initialValues = useMemo(
    () => ({
      position: positions[0]?.id,
      fullNameEnSource: "auto" as const,
    }),
    [positions]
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

  const resumeBlock = (
    <div className="mt-5 space-y-2 rounded-xl border border-border/60 bg-background/40 p-4">
      <p className="text-sm font-medium text-foreground">{tDrawer("resume.title")}</p>
      {resume ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
            <a
              href={resume.fileDataUrl ?? resume.filePath ?? "#"}
              download={resume.fileName}
              className="truncate text-sm text-primary hover:underline"
            >
              {resume.fileName}
            </a>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={tDrawer("resume.remove")}
            onClick={() => setResume(null)}
          >
            <XIcon className="size-4" />
          </Button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <PaperclipIcon className="size-4" />
          {tDrawer("resume.select")}
          <input
            type="file"
            className="sr-only"
            accept=".pdf,.doc,.docx,.txt"
            onChange={(event) => void handleResumeChange(event.target.files?.[0])}
          />
        </label>
      )}
    </div>
  );

  const handleResumeChange = async (file: File | undefined) => {
    if (!file) return;

    const validation = validateResumeFile(file);
    if (!validation.ok) {
      toast.error(
        validation.messageKey === "tooLarge"
          ? tDrawer("resume.tooLarge")
          : tDrawer("resume.invalidType")
      );
      return;
    }

    try {
      setResume(await createResumeDocumentFromFile(file, user?.fullName ?? "System"));
    } catch {
      toast.error(tDrawer("resume.readFailed"));
    }
  };

  const handleFormError = useCallback(() => {
    submissionFailed.current = true;
  }, []);

  const handleSubmit = async (
    values: CandidateFieldFormValues,
    options?: CandidateFormSubmitOptions
  ) => {
    submissionFailed.current = false;
    await onSubmit(values, resume ?? undefined, { ...options, createdFrom: options?.createdFrom ?? "manual" });
    if (submissionFailed.current) return;

    setResume(null);
    onOpenChange(false);
  };

  useEffect(() => {
    if (!open) {
      setResume(null);
      submissionFailed.current = false;
    }
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton
        className="w-full border-border bg-card p-0 sm:max-w-[560px]"
      >
        <AnimatePresence mode="wait">
          {open && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, x: 12 }}
              transition={{ duration: 0.2 }}
              className="flex h-full flex-col"
            >
              <SheetHeader className="border-b border-border px-6 py-5 text-left">
                <SheetTitle className="text-lg font-semibold">{tDrawer("title")}</SheetTitle>
              </SheetHeader>

              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto px-6 py-5">
                  <DynamicCandidateForm
                    key={open ? "create-open" : "create-closed"}
                    initialValues={initialValues}
                    includeFieldKeys={[...CREATE_CANDIDATE_FIELD_KEYS]}
                    submitLabel={t("createCandidate")}
                    cancelLabel={tActions("cancel")}
                    onCancel={() => onOpenChange(false)}
                    onSubmit={handleSubmit}
                    enablePhoneDuplicateCheck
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
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </SheetContent>
    </Sheet>
  );
}

export { CandidateDrawer };
