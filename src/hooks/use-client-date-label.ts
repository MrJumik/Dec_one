"use client";

import { format } from "date-fns";
import { useEffect, useState } from "react";

import { useMounted } from "@/hooks/use-mounted";

function useClientDateLabel(
  formatString: string,
  placeholder = "\u00A0"
): { label: string; isoDate: string } {
  const mounted = useMounted();
  const [label, setLabel] = useState(placeholder);
  const [isoDate, setIsoDate] = useState("");

  useEffect(() => {
    const now = new Date();
    setLabel(format(now, formatString));
    setIsoDate(format(now, "yyyy-MM-dd"));
  }, [formatString]);

  if (!mounted) {
    return { label: placeholder, isoDate: "" };
  }

  return { label, isoDate };
}

export { useClientDateLabel };
