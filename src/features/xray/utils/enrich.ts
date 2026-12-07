import type {
  XRayResultKind,
  XRayResultStatus,
  XRaySearchResult,
} from "@/features/xray/types/xray.types";
import type { XRaySearchMode } from "@/features/xray/utils/modes";
import type { XRayUrlAvailability } from "@/features/xray/utils/url-status";

export function canonicalXRayUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    parsed.hostname = parsed.hostname.replace(/^www\./, "").toLowerCase();
    for (const key of [...parsed.searchParams.keys()]) {
      if (key.toLowerCase().startsWith("utm_") || key === "fbclid") {
        parsed.searchParams.delete(key);
      }
    }
    parsed.pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    const query = parsed.searchParams.toString();
    return `${parsed.protocol}//${parsed.hostname}${parsed.pathname}${
      query ? `?${query}` : ""
    }`;
  } catch {
    return url;
  }
}

export function inferXRayLocation(
  text: string,
  locations: string[]
): string | null {
  const haystack = text.toLocaleLowerCase("uk");
  return (
    locations.find((location) =>
      haystack.includes(location.toLocaleLowerCase("uk"))
    ) ?? null
  );
}

export function applyXRayAvailability(
  result: XRaySearchResult,
  availability: XRayUrlAvailability
): XRaySearchResult {
  if (availability === "live") {
    return {
      ...result,
      status: "live",
      isAccessible: true,
      isGeneratedSnapshot: false,
    };
  }

  if (availability === "unavailable") {
    const generated = Boolean(result.snippet || result.title);
    return {
      ...result,
      isAccessible: false,
      isGeneratedSnapshot: generated,
      status: (generated ? "generated" : "unavailable") as XRayResultStatus,
    };
  }

  return {
    ...result,
    status: "unknown",
    isAccessible: null,
    isGeneratedSnapshot: false,
  };
}

export function xRayKindForMode(
  mode: XRaySearchMode,
  socialKind: XRayResultKind
): XRayResultKind {
  if (mode === "companies") {
    return "company";
  }
  if (mode === "social") {
    return socialKind;
  }
  return "candidate";
}
