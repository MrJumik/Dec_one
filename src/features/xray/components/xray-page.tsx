"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SearchIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { CandidatePreview } from "@/features/xray/components/candidate-preview";
import { ChipInput } from "@/features/xray/components/chip-input";
import { GeneratedQueries } from "@/features/xray/components/generated-queries";
import { ResultCard } from "@/features/xray/components/result-card";
import { SourceSelect } from "@/features/xray/components/source-select";
import { useXRayHistory } from "@/features/xray/hooks/use-xray-history";
import {
  useXRaySearchMutation,
  useXRayUrlStatusMutation,
} from "@/features/xray/hooks/use-xray-search";
import {
  trackXRayOriginalOpen,
  trackXRayResultOpen,
  trackXRaySearchPerformed,
} from "@/features/xray/utils/analytics-client";
import { applyXRayAvailability, canonicalXRayUrl } from "@/features/xray/utils/enrich";
import {
  formatXRayDuration,
  formatXRayHistoryTime,
  formatXRayLocationsLine,
  formatXRayModeLabel,
  formatXRaySourceLine,
} from "@/features/xray/utils/format";
import {
  XRAY_MODE_COPY,
  XRAY_VISIBLE_SEARCH_MODES,
  type XRaySearchMode,
} from "@/features/xray/utils/modes";
import { buildXRayQueries } from "@/features/xray/utils/query-builder";
import { XRayApiError } from "@/features/xray/services/xray-api.service";
import {
  getXRaySourcesForMode,
  sanitizeXRaySourceIds,
  type XRaySourceId,
} from "@/features/xray/utils/sources";
import type {
  XRayHistoryItem,
  XRaySearchFilters,
  XRaySearchResponse,
  XRaySearchResult,
} from "@/features/xray/types/xray.types";
import { canSubmitXRaySearch, XRAY_MAX_NAME_LENGTH } from "@/features/xray/utils/validate";
import { fadeIn } from "@/lib/motion/presets";

type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: XRaySearchResponse }
  | { status: "error"; message: string; code?: string };

function createHistoryId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `xray-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function XRayPage() {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("xray");
  const [mode, setMode] = useState<XRaySearchMode>("candidates");
  const [name, setName] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [mandatorySkills, setMandatorySkills] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [selectedSources, setSelectedSources] = useState<XRaySourceId[]>([]);
  const [excludeKeywords, setExcludeKeywords] = useState<string[]>([]);
  const [searchState, setSearchState] = useState<SearchState>({ status: "idle" });
  const [selectedResult, setSelectedResult] = useState<XRaySearchResult | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const inFlightRef = useRef(false);

  const searchMutation = useXRaySearchMutation();
  const urlStatusMutation = useXRayUrlStatusMutation();
  const {
    items: history,
    isLoading: isHistoryLoading,
    saveMutation,
    deleteMutation,
  } = useXRayHistory();

  const copy = XRAY_MODE_COPY[mode];
  const modeSources = getXRaySourcesForMode(mode);
  const filters = useMemo<XRaySearchFilters>(
    () => ({
      name: name.trim(),
      skills: mode === "candidates" ? [...mandatorySkills] : skills,
      mandatorySkills: mode === "candidates" ? mandatorySkills : [],
      optionalSkills: mode === "candidates" ? [] : skills,
      exactMandatorySkills: mode === "candidates",
      exactOptionalSkills: false,
      locations,
      sources: selectedSources,
      mode,
      excludeKeywords,
    }),
    [excludeKeywords, locations, mandatorySkills, mode, name, selectedSources, skills]
  );
  const canSearch = canSubmitXRaySearch(filters);
  const generatedQueries = useMemo(
    () => (canSearch ? buildXRayQueries(filters) : []),
    [canSearch, filters]
  );
  const isLoading = searchState.status === "loading";
  const success = searchState.status === "success" ? searchState.data : null;

  async function refreshStatuses(results: XRaySearchResult[]) {
    if (results.length === 0) {
      return;
    }

    try {
      const statuses = await urlStatusMutation.mutateAsync(
        results.map((result) => result.url)
      );
      setSearchState((current) => {
        if (current.status !== "success") {
          return current;
        }
        return {
          status: "success",
          data: {
            ...current.data,
            results: current.data.results.map((result) =>
              statuses[result.url]
                ? applyXRayAvailability(result, statuses[result.url])
                : result
            ),
          },
        };
      });
      setSelectedResult((current) =>
        current && statuses[current.url]
          ? applyXRayAvailability(current, statuses[current.url])
          : current
      );
    } catch {
      // Availability checks must never hide search results.
    }
  }

  async function handleSearch(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!canSearch || inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    setSelectedResult(null);
    setSearchState({ status: "loading" });

    const sourcePages = Object.fromEntries(
      selectedSources.map((sourceId) => [sourceId, 1])
    ) as Partial<Record<XRaySourceId, number>>;

    try {
      const payload = await searchMutation.mutateAsync({
        filters,
        provider: "serper",
        sourcePages,
      });

      saveMutation.mutate({
        id: createHistoryId(),
        name: payload.filters.name,
        skills: payload.filters.skills,
        mandatorySkills: payload.filters.mandatorySkills,
        optionalSkills: [],
        exactMandatorySkills: false,
        exactOptionalSkills: false,
        locations: payload.filters.locations,
        sources: payload.filters.sources,
        createdAt: new Date().toISOString(),
        mode: payload.filters.mode,
        excludeKeywords: payload.filters.excludeKeywords ?? [],
      });

      setSearchState({ status: "success", data: payload });
      trackXRaySearchPerformed(payload.filters, {
        resultCount: payload.resultCount,
        durationMs: payload.durationMs,
      });
      void refreshStatuses(payload.results);
    } catch (error) {
      const apiError =
        error instanceof XRayApiError
          ? error
          : new XRayApiError(t("state.errorFallback"));
      setSearchState({
        status: "error",
        message: apiError.message || t("state.errorFallback"),
        code: apiError.code,
      });
    } finally {
      inFlightRef.current = false;
    }
  }

  async function handleLoadMore() {
    if (
      searchState.status !== "success" ||
      !searchState.data.hasMore ||
      isLoadingMore ||
      inFlightRef.current
    ) {
      return;
    }

    const current = searchState.data;
    const nextPages = { ...current.sourcePages };
    const failedSources = new Set(
      current.sourceErrors.map((item) => item.sourceId)
    );

    for (const sourceId of current.filters.sources) {
      if (current.exhaustedSources.includes(sourceId)) {
        continue;
      }
      if (failedSources.has(sourceId)) {
        nextPages[sourceId] = current.sourcePages[sourceId] ?? 1;
        continue;
      }
      nextPages[sourceId] = (nextPages[sourceId] ?? 1) + 1;
    }

    setIsLoadingMore(true);
    try {
      const payload = await searchMutation.mutateAsync({
        filters: current.filters,
        sourcePages: nextPages,
      });
      const existing = current.results;
      const seen = new Set(existing.map((result) => canonicalXRayUrl(result.url)));
      const appended = payload.results.filter((result) => {
        const key = canonicalXRayUrl(result.url);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      const merged = [...existing, ...appended].sort(
        (left, right) => right.relevanceScore - left.relevanceScore
      );
      const sourceErrors = [...current.sourceErrors];
      for (const error of payload.sourceErrors) {
        if (!sourceErrors.some((item) => item.sourceId === error.sourceId)) {
          sourceErrors.push(error);
        }
      }

      setSearchState({
        status: "success",
        data: {
          ...payload,
          filters: current.filters,
          generatedQueries: current.generatedQueries,
          results: merged,
          resultCount: merged.length,
          sourcePages: { ...current.sourcePages, ...payload.sourcePages },
          exhaustedSources: [
            ...new Set([...current.exhaustedSources, ...payload.exhaustedSources]),
          ],
          sourceErrors,
        },
      });
      void refreshStatuses(appended);
    } catch {
      // Keep already loaded results visible.
    } finally {
      setIsLoadingMore(false);
    }
  }

  function restoreHistoryItem(item: XRayHistoryItem) {
    const nextMode = XRAY_VISIBLE_SEARCH_MODES.includes(item.mode)
      ? item.mode
      : "candidates";
    setMode(nextMode);
    setName(item.name);
    setSkills(item.skills);
    setMandatorySkills(item.mandatorySkills);
    setLocations(item.locations);
    setSelectedSources(sanitizeXRaySourceIds(nextMode, item.sources));
    setExcludeKeywords(item.excludeKeywords ?? []);
    setSelectedResult(null);
    setSearchState({ status: "idle" });
  }

  function deleteHistoryItem(id: string) {
    deleteMutation.mutate(id, {
      onError: (error) => toast.error(error.message),
    });
  }

  function resetFilters() {
    setName("");
    setSkills([]);
    setMandatorySkills([]);
    setLocations([]);
    setSelectedSources([]);
    setExcludeKeywords([]);
    setSelectedResult(null);
    setSearchState({ status: "idle" });
  }

  function openResult(result: XRaySearchResult) {
    setSelectedResult(result);
    if (!success) return;
    const position = success.results.findIndex((item) => item.id === result.id) + 1;
    trackXRayResultOpen(success.filters, result, position);
  }

  return (
    <motion.div
      className="mx-auto max-w-[1600px] space-y-5 sm:space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary sm:size-11">
          <SearchIcon className="size-5" aria-hidden />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
            {t("eyebrow")}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5 sm:space-y-6">
          <Card>
            <CardHeader className="p-5 pb-4 sm:p-6">
              <CardTitle>{t("form.sectionTitle")}</CardTitle>
              <CardDescription>{t("form.sectionHint")}</CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0 sm:p-6">
              <form
                onSubmit={(event) => void handleSearch(event)}
                className="space-y-4 sm:space-y-5"
              >
                <div className="space-y-2">
                  <Label htmlFor="xray-name">{copy.nameLabel}</Label>
                  <Input
                    id="xray-name"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value.slice(0, XRAY_MAX_NAME_LENGTH))
                    }
                    placeholder={copy.namePlaceholder}
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="xray-mandatory-skills">
                    {t("form.mandatorySkills")}{" "}
                    <span className="font-normal text-muted-foreground">
                      ({t("form.required")})
                    </span>
                  </Label>
                  <ChipInput
                    id="xray-mandatory-skills"
                    values={mandatorySkills}
                    onChange={setMandatorySkills}
                    placeholder={t("form.skillsPlaceholder")}
                    disabled={isLoading}
                  />
                </div>

                <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="xray-locations">{copy.locationsLabel}</Label>
                    <ChipInput
                      id="xray-locations"
                      values={locations}
                      onChange={setLocations}
                      placeholder={copy.locationsPlaceholder}
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      {copy.sourcesLabel}
                    </p>
                    <SourceSelect
                      sources={modeSources}
                      selected={selectedSources}
                      onChange={setSelectedSources}
                      disabled={isLoading}
                    />
                    {selectedSources.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {t("form.chooseSources")}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="xray-exclude-keywords">
                    {t("form.exclude")}{" "}
                    <span className="font-normal text-muted-foreground">
                      {t("form.excludeOptional")}
                    </span>
                  </Label>
                  <ChipInput
                    id="xray-exclude-keywords"
                    values={excludeKeywords}
                    onChange={setExcludeKeywords}
                    placeholder={t("form.excludePlaceholder")}
                    disabled={isLoading}
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    {t("form.mode")}: {" "}
                    <span className="text-foreground">{formatXRayModeLabel(mode)}</span>
                  </p>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={!canSearch || isLoading}
                    className="w-full sm:w-auto"
                  >
                    {isLoading ? t("form.searching") : t("form.submit")}
                  </Button>
                </div>

                <GeneratedQueries queries={generatedQueries} />
              </form>
            </CardContent>
          </Card>

          <section aria-live="polite">
            {searchState.status === "idle" ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-5 py-10 text-center">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <SearchIcon className="size-5" aria-hidden />
                </span>
                <p className="text-sm font-medium text-foreground">
                  {t("state.idleTitle")}
                </p>
                <p className="max-w-md text-sm text-muted-foreground">
                  {t("state.idle")}
                </p>
              </div>
            ) : null}

            {searchState.status === "loading" ? (
              <div className="flex items-center justify-center gap-3 rounded-2xl border border-border bg-card px-5 py-10 text-sm text-muted-foreground">
                <Spinner />
                {t("state.loading")}
              </div>
            ) : null}

            {searchState.status === "error" ? (
              <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-5 py-5 text-sm">
                <p className="text-foreground">{searchState.message}</p>
                {searchState.code === "MISSING_API_KEY" ? (
                  <p className="mt-3 text-muted-foreground">
                    {t("state.missingApiKey")}
                  </p>
                ) : null}
              </div>
            ) : null}

            {success ? (
              <div>
                <div className="mb-3 flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                  <p>
                    {mode === "candidates"
                      ? t("results.found", { count: success.resultCount })
                      : t("results.shown", { count: success.resultCount })}
                  </p>
                  <p>
                    {t("results.duration", {
                      duration: formatXRayDuration(success.durationMs),
                    })}
                  </p>
                </div>

                {success.sourceErrors.length > 0 ? (
                  <div className="mb-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
                    <p className="font-medium">{t("results.sourceErrors")}</p>
                    <ul className="mt-2 space-y-1 text-muted-foreground">
                      {success.sourceErrors.map((item) => (
                        <li key={item.sourceId}>
                          {item.sourceLabel}: {item.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {success.results.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-5 py-10 text-center">
                    <p className="text-sm font-medium text-foreground">
                      {t("results.emptyTitle")}
                    </p>
                    <p className="max-w-md text-sm text-muted-foreground">
                      {t("results.empty")}
                    </p>
                    <Button type="button" variant="outline" onClick={resetFilters}>
                      {t("results.clearFilters")}
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {success.results.map((result, index) => (
                      <li key={result.id}>
                        <ResultCard
                          result={result}
                          selected={selectedResult?.id === result.id}
                          onSelect={openResult}
                        />
                        <span className="sr-only">{index + 1}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {success.hasMore ? (
                  <div className="mt-4 flex justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => void handleLoadMore()}
                      disabled={isLoadingMore}
                      className="w-full sm:w-auto"
                    >
                      {isLoadingMore
                        ? t("results.loadingMore")
                        : t("results.loadMore")}
                    </Button>
                  </div>
                ) : success.results.length > 0 ? (
                  <p className="mt-4 text-center text-sm text-muted-foreground">
                    {success.reachedProviderLimit
                      ? t("results.limitEnd")
                      : t("results.end")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>

        <aside className="xl:sticky xl:top-6 xl:self-start">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-sm">{t("history.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              {isHistoryLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner size="sm" />
                  ...
                </div>
              ) : history.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("history.empty")}</p>
              ) : (
                <ul className="space-y-2">
                  {history.map((item) => (
                    <li key={item.id}>
                      <div className="rounded-xl border border-border bg-background/40 p-3 transition hover:border-hover-border hover:bg-hover">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => restoreHistoryItem(item)}
                            className="min-w-0 flex-1 py-1 text-left"
                          >
                            <p className="text-[11px] font-medium uppercase tracking-wide text-primary">
                              {formatXRayModeLabel(item.mode)}
                            </p>
                            <p className="mt-1 truncate text-sm font-medium text-foreground">
                              {item.name}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {formatXRayLocationsLine(
                                item.locations,
                                item.mandatorySkills.length +
                                  item.optionalSkills.length ||
                                  item.skills.length
                              )}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {formatXRaySourceLine(item.sources)}
                            </p>
                            <p className="mt-1 text-[11px] text-muted-foreground/80">
                              {formatXRayHistoryTime(item.createdAt)}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteHistoryItem(item.id)}
                            disabled={deleteMutation.isPending}
                            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-hover hover:text-foreground"
                            aria-label={t("history.delete", { name: item.name })}
                          >
                            <Trash2Icon className="size-4" aria-hidden />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      <CandidatePreview
        result={selectedResult}
        locations={locations}
        onClose={() => setSelectedResult(null)}
        onOpenOriginal={(result) => {
          if (!success) return;
          const position =
            success.results.findIndex((item) => item.id === result.id) + 1;
          trackXRayOriginalOpen(success.filters, result, position);
        }}
      />
    </motion.div>
  );
}

export { XRayPage };
