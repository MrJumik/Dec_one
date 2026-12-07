"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import {
  type AppLocale,
  persistLocale,
  readStoredLocale,
  resolveLocale,
} from "@/i18n/locale";

function LocaleSync() {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const hasSynced = useRef(false);

  useEffect(() => {
    if (hasSynced.current) {
      return;
    }

    hasSynced.current = true;
    const stored = readStoredLocale();

    if (stored && stored !== locale) {
      persistLocale(stored);
      router.refresh();
      return;
    }

    if (!stored) {
      persistLocale(resolveLocale(locale));
    }
  }, [locale, router]);

  return null;
}

export { LocaleSync };
