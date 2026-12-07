import { isXRaySearchMode } from "@/features/xray/utils/modes";
import {
  sanitizeXRaySourceIds,
  type XRaySourceId,
} from "@/features/xray/utils/sources";
import type { XRayHistoryItem } from "@/features/xray/types/xray.types";

export const XRAY_HISTORY_LIMIT = 10;

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function parseXRayHistoryItem(value: unknown): XRayHistoryItem | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Partial<XRayHistoryItem> & { sources?: unknown };
  if (
    typeof item.id !== "string" ||
    !item.id ||
    typeof item.name !== "string" ||
    !isStringArray(item.skills) ||
    !isStringArray(item.locations) ||
    !isStringArray(item.sources) ||
    typeof item.createdAt !== "string"
  ) {
    return null;
  }

  const mode = isXRaySearchMode(item.mode) ? item.mode : "candidates";
  const sources = sanitizeXRaySourceIds(mode, item.sources);

  return {
    id: item.id,
    name: item.name,
    skills: item.skills,
    mandatorySkills: isStringArray(item.mandatorySkills)
      ? item.mandatorySkills
      : [],
    optionalSkills: isStringArray(item.optionalSkills) ? item.optionalSkills : [],
    exactMandatorySkills: item.exactMandatorySkills === true,
    exactOptionalSkills: item.exactOptionalSkills === true,
    locations: item.locations,
    sources,
    createdAt: item.createdAt,
    mode,
    excludeKeywords: isStringArray(item.excludeKeywords)
      ? item.excludeKeywords
      : [],
  };
}

export function prependXRayHistoryItem(
  items: readonly XRayHistoryItem[],
  nextItem: XRayHistoryItem
): XRayHistoryItem[] {
  return [nextItem, ...items].slice(0, XRAY_HISTORY_LIMIT);
}

export function removeXRayHistoryItem(
  items: readonly XRayHistoryItem[],
  id: string
): XRayHistoryItem[] {
  return items.filter((item) => item.id !== id);
}

export function normalizeXRayHistoryList(value: unknown): XRayHistoryItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map(parseXRayHistoryItem)
    .filter((item): item is XRayHistoryItem => Boolean(item))
    .slice(0, XRAY_HISTORY_LIMIT);
}

export type { XRayHistoryItem, XRaySourceId };
