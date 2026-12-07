"use client";

import { format, formatDistanceToNow } from "date-fns";
import { enUS, uk, type Locale } from "date-fns/locale";
import { useEffect, useMemo, useState } from "react";

import { useMounted } from "@/hooks/use-mounted";

type RelativeTimeInput = Date | string | number;

function parseRelativeTimeInput(input: RelativeTimeInput): Date {
  if (input instanceof Date) {
    return input;
  }

  if (typeof input === "number") {
    return new Date(input);
  }

  return new Date(input.includes("T") ? input : `${input}T00:00:00`);
}

function getStableTimeLabel(input: RelativeTimeInput): string {
  return format(parseRelativeTimeInput(input), "MMM d, yyyy");
}

function resolveLocale(locale?: string): Locale | undefined {
  if (locale === "uk") {
    return uk;
  }

  if (locale === "en") {
    return enUS;
  }

  return undefined;
}

function useRelativeTimeLabel(
  input: RelativeTimeInput,
  options?: { locale?: string; addSuffix?: boolean }
): string {
  const mounted = useMounted();
  const date = useMemo(() => parseRelativeTimeInput(input), [input]);
  const stableLabel = useMemo(() => getStableTimeLabel(input), [input]);
  const [label, setLabel] = useState(stableLabel);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    setLabel(
      formatDistanceToNow(date, {
        addSuffix: options?.addSuffix ?? true,
        locale: resolveLocale(options?.locale),
      })
    );
  }, [date, mounted, options?.addSuffix, options?.locale]);

  return mounted ? label : stableLabel;
}

export { getStableTimeLabel, useRelativeTimeLabel };
