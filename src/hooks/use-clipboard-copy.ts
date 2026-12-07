"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { copyToClipboard } from "@/features/candidates/utils/clipboard";

export function useClipboardCopy() {
  const t = useTranslations("common.copy");

  return useCallback(
    async (text: string) => {
      const ok = await copyToClipboard(text);
      if (ok) {
        toast.success(t("clipboard"));
      } else {
        toast.error(t("failed"));
      }
      return ok;
    },
    [t]
  );
}
