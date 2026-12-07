import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";

import type {
  Candidate,
  CandidateFiltersState,
} from "@/features/candidates/types/candidate.types";
import { keywordMatches } from "@/features/candidates/utils/candidate-keywords";
import { matchesCandidateSearch } from "@/features/candidates/utils/candidate-search";
import { filterDuplicateCandidates } from "@/lib/duplicate-detection/duplicate-index";

export type CandidateDatePreset = "lastWeek" | "lastMonth" | "lastDay" | "previousDay";

export interface CandidateDateRange {
  dateFrom: string;
  dateTo: string;
}

export function toDateInputValue(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** Presets use calendar boundaries: Mon–Sun, the 1st–last day, today or yesterday. */
export function getCandidateDatePresetRange(
  preset: CandidateDatePreset,
  now: Date = new Date()
): CandidateDateRange {
  switch (preset) {
    case "lastWeek":
      return {
        dateFrom: toDateInputValue(startOfWeek(now, { weekStartsOn: 1 })),
        dateTo: toDateInputValue(endOfWeek(now, { weekStartsOn: 1 })),
      };
    case "lastMonth":
      return {
        dateFrom: toDateInputValue(startOfMonth(now)),
        dateTo: toDateInputValue(endOfMonth(now)),
      };
    case "lastDay":
      return {
        dateFrom: toDateInputValue(startOfDay(now)),
        dateTo: toDateInputValue(endOfDay(now)),
      };
    case "previousDay": {
      const previous = subDays(startOfDay(now), 1);
      return {
        dateFrom: toDateInputValue(previous),
        dateTo: toDateInputValue(endOfDay(previous)),
      };
    }
  }
}

function parseBoundary(value: string, edge: "start" | "end"): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return edge === "start" ? startOfDay(parsed) : endOfDay(parsed);
}

function matchesDateFilter(createdAt: string, dateFrom: string, dateTo: string): boolean {
  if (!dateFrom && !dateTo) return true;

  const date = parseISO(createdAt);
  if (Number.isNaN(date.getTime())) return false;

  const from = parseBoundary(dateFrom, "start");
  const to = parseBoundary(dateTo, "end");
  if (from && isBefore(date, from)) return false;
  if (to && isAfter(date, to)) return false;
  if (from && to && !isWithinInterval(date, { start: from, end: to })) return false;

  return true;
}

export function filterCandidates(
  candidates: Candidate[],
  filters: CandidateFiltersState
): Candidate[] {
  const query = filters.search.trim();

  const result = filterDuplicateCandidates(candidates, filters.duplicatesOnly);

  return result.filter((candidate) => {
    if (query && !matchesCandidateSearch(candidate, query)) {
      return false;
    }

    if (!keywordMatches(candidate.keywords, filters.keywords)) {
      return false;
    }

    if (filters.position !== "all" && candidate.position !== filters.position) {
      return false;
    }

    if (filters.stage !== "all" && candidate.stage !== filters.stage) {
      return false;
    }

    if (filters.risk !== "all" && candidate.risk !== filters.risk) {
      return false;
    }

    if (filters.recruiter !== "all" && candidate.recruiter !== filters.recruiter) {
      return false;
    }

    if (filters.source !== "all" && candidate.source !== filters.source) {
      return false;
    }

    if (!matchesDateFilter(candidate.createdAt, filters.dateFrom, filters.dateTo)) {
      return false;
    }

    return true;
  });
}

export function hasActiveFilters(filters: CandidateFiltersState): boolean {
  return (
    filters.search.trim() !== "" ||
    filters.keywords.trim() !== "" ||
    filters.position !== "all" ||
    filters.stage !== "all" ||
    filters.risk !== "all" ||
    filters.recruiter !== "all" ||
    filters.source !== "all" ||
    filters.dateFrom !== "" ||
    filters.dateTo !== ""
  );
}
