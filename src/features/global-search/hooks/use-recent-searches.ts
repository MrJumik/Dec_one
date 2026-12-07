"use client";

import { useCallback, useEffect, useState } from "react";

import {
  MAX_RECENT_SEARCHES,
} from "@/features/global-search/constants/search.constants";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { readStorageItem, writeStorageItem } from "@/lib/storage/local-storage";

function readRecentSearches(): string[] {
  const parsed = readStorageItem<string[]>(STORAGE_KEYS.RECENT_SEARCHES, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === "string").slice(0, MAX_RECENT_SEARCHES);
}

function writeRecentSearches(searches: string[]): void {
  writeStorageItem(STORAGE_KEYS.RECENT_SEARCHES, searches.slice(0, MAX_RECENT_SEARCHES));
}

function useRecentSearches() {
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    setRecentSearches(readRecentSearches());
  }, []);

  const addRecentSearch = useCallback((query: string) => {
    const normalized = query.trim();
    if (!normalized) return;

    setRecentSearches((current) => {
      const next = [normalized, ...current.filter((item) => item !== normalized)].slice(
        0,
        MAX_RECENT_SEARCHES
      );
      writeRecentSearches(next);
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    writeRecentSearches([]);
  }, []);

  return { recentSearches, addRecentSearch, clearRecentSearches };
}

export { useRecentSearches };
