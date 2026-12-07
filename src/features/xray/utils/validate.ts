import { XRayServiceError } from "@/features/xray/utils/errors";
import { isXRaySearchMode } from "@/features/xray/utils/modes";
import {
  sanitizeXRaySourceIds,
  type XRaySourceId,
} from "@/features/xray/utils/sources";
import type { XRaySearchFilters } from "@/features/xray/types/xray.types";

export const XRAY_MAX_QUERY_LENGTH = 600;
export const XRAY_MAX_NAME_LENGTH = 80;
export const XRAY_MAX_TAG_LENGTH = 60;
export const XRAY_MAX_TAGS = 20;

export function normalizeXRayQuery(rawQuery: unknown): string {
  if (typeof rawQuery !== "string") {
    throw new XRayServiceError("EMPTY_QUERY", "Введіть пошуковий запит.", 400);
  }

  const query = rawQuery.trim();
  if (!query) {
    throw new XRayServiceError("EMPTY_QUERY", "Введіть пошуковий запит.", 400);
  }
  if (query.length > XRAY_MAX_QUERY_LENGTH) {
    throw new XRayServiceError(
      "QUERY_TOO_LONG",
      `Запит занадто довгий. Максимум ${XRAY_MAX_QUERY_LENGTH} символів.`,
      400
    );
  }
  return query;
}

export function normalizeXRayTagList(
  value: unknown,
  fieldLabel: string
): string[] {
  if (!Array.isArray(value)) {
    throw new XRayServiceError(
      "EMPTY_FILTERS",
      `Некоректний список: ${fieldLabel}.`,
      400
    );
  }

  const tags: string[] = [];
  const seen = new Set<string>();

  for (const item of value) {
    if (typeof item !== "string") {
      continue;
    }

    const tag = item.trim();
    if (!tag) {
      continue;
    }
    if (tag.length > XRAY_MAX_TAG_LENGTH) {
      throw new XRayServiceError(
        "QUERY_TOO_LONG",
        `${fieldLabel} не може бути довшим за ${XRAY_MAX_TAG_LENGTH} символів.`,
        400
      );
    }

    const key = tag.toLocaleLowerCase("uk");
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    tags.push(tag);
  }

  if (tags.length > XRAY_MAX_TAGS) {
    throw new XRayServiceError(
      "QUERY_TOO_LONG",
      `Можна додати максимум ${XRAY_MAX_TAGS} значень у полі «${fieldLabel}».`,
      400
    );
  }

  return tags;
}

export function normalizeXRayFilters(raw: unknown): XRaySearchFilters {
  if (!raw || typeof raw !== "object") {
    throw new XRayServiceError(
      "EMPTY_FILTERS",
      "Заповніть назву пошуку та хоча б один критерій.",
      400
    );
  }

  const input = raw as Partial<XRaySearchFilters> & { skills?: unknown };
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const mode = isXRaySearchMode(input.mode) ? input.mode : "candidates";

  if (!name) {
    throw new XRayServiceError(
      "EMPTY_NAME",
      "Вкажіть, кого або що шукаємо.",
      400
    );
  }
  if (name.length > XRAY_MAX_NAME_LENGTH) {
    throw new XRayServiceError(
      "QUERY_TOO_LONG",
      `Назва пошуку занадто довга. Максимум ${XRAY_MAX_NAME_LENGTH} символів.`,
      400
    );
  }

  const legacySkills = normalizeXRayTagList(input.skills ?? [], "Ключові слова");
  const mandatorySkills = normalizeXRayTagList(
    input.mandatorySkills ?? [],
    "Обов'язкові навички"
  );
  const optionalFromInput = normalizeXRayTagList(
    input.optionalSkills ?? [],
    "Додаткові навички"
  );
  const optionalSkills =
    optionalFromInput.length > 0 || mandatorySkills.length > 0
      ? optionalFromInput
      : legacySkills;
  const skills = [...mandatorySkills, ...optionalSkills];
  const locations = normalizeXRayTagList(input.locations ?? [], "Місто пошуку");

  if (skills.length === 0 && locations.length === 0) {
    throw new XRayServiceError(
      "EMPTY_FILTERS",
      "Додайте хоча б одну навичку, ключове слово або місто.",
      400
    );
  }

  const sources = sanitizeXRaySourceIds(mode, input.sources);
  if (sources.length === 0) {
    throw new XRayServiceError(
      "NO_SOURCES",
      "Оберіть хоча б одне джерело пошуку.",
      400
    );
  }

  const excludeKeywords = normalizeXRayTagList(
    (input as { excludeKeywords?: unknown }).excludeKeywords ?? [],
    "Виключити слова"
  );

  return {
    name,
    skills,
    mandatorySkills,
    optionalSkills,
    exactMandatorySkills: input.exactMandatorySkills === true,
    exactOptionalSkills: input.exactOptionalSkills === true,
    locations,
    sources,
    mode,
    excludeKeywords,
  };
}

export function canSubmitXRaySearch(filters: {
  name: string;
  skills: string[];
  mandatorySkills?: string[];
  optionalSkills?: string[];
  locations: string[];
  sources: XRaySourceId[];
}): boolean {
  const hasSkills =
    filters.skills.length > 0 ||
    (filters.mandatorySkills?.length ?? 0) > 0 ||
    (filters.optionalSkills?.length ?? 0) > 0;

  return (
    filters.name.trim().length > 0 &&
    filters.name.trim().length <= XRAY_MAX_NAME_LENGTH &&
    (hasSkills || filters.locations.length > 0) &&
    filters.sources.length > 0
  );
}

export function normalizeXRaySourcePages(
  raw: unknown
): Partial<Record<XRaySourceId, number>> {
  if (!raw || typeof raw !== "object") {
    return {};
  }

  const pages: Partial<Record<XRaySourceId, number>> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "number" && Number.isFinite(value) && value >= 1) {
      pages[key as XRaySourceId] = Math.floor(value);
    }
  }
  return pages;
}
