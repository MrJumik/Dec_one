"use client";

import { FileTextIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { PermissionGate } from "@/features/auth/guards/permission-gate";

interface CandidatesHeaderProps {
  onAddCandidate: () => void;
  onReadCv: () => void;
}

function CandidatesHeader({ onAddCandidate, onReadCv }: CandidatesHeaderProps) {
  const t = useTranslations("candidates");

  return (
    <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
        <p className="text-sm font-normal text-muted-foreground">{t("subtitle")}</p>
      </div>

      <PermissionGate permission="edit_candidates">
        <div className="flex w-full flex-col items-end gap-2 sm:w-auto">
          <Button size="sm" className="rounded-xl" onClick={onAddCandidate}>
            <PlusIcon className="size-4" aria-hidden />
            {t("addCandidate")}
          </Button>
          <Button variant="outline" size="sm" className="rounded-xl" onClick={onReadCv}>
            <FileTextIcon className="size-4" aria-hidden />
            {t("cvReader.action")}
          </Button>
        </div>
      </PermissionGate>
    </div>
  );
}

export { CandidatesHeader };
