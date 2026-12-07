"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeftIcon, CalendarIcon, PencilIcon, PlusIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePermission } from "@/features/auth/context/permission-context";
import {
  isCandidateBaseId,
  type CandidateBaseId,
} from "@/features/candidates/constants/candidate-bases";
import { useActiveBase } from "@/features/candidates/hooks/use-active-base";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import { normalizeKeywords } from "@/features/candidates/utils/candidate-keywords";
import { PositionAccessFields } from "@/features/positions/components/position-access-fields";
import {
  DepartmentSelectField,
  HiringManagerSelectField,
  RecruiterSelectField,
} from "@/features/positions/components/entity-select-fields";
import { PositionDatePicker } from "@/features/positions/components/position-date-picker";
import { PositionCandidatesSection } from "@/features/positions/components/position-candidates-section";
import { PositionHiringProgress } from "@/features/positions/components/position-hiring-progress";
import { PositionPriorityBadge } from "@/features/positions/components/position-priority-badge";
import { PositionRecommendationsSection } from "@/features/positions/components/position-recommendations-section";
import { PositionSection } from "@/features/positions/components/position-section";
import { PositionStatusBadge } from "@/features/positions/components/position-status-badge";
import { CURRENCIES } from "@/features/positions/constants/mock-positions";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { localPositionBaseApi } from "@/features/positions/services/local-position-base-api.service";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import type {
  Position,
  PositionPriority,
  PositionStatus,
} from "@/features/positions/types/position.types";
import {
  formatPositionDeadline,
  withDerivedHiredCount,
} from "@/features/positions/utils/position-helpers";
import { vacancyMatchesBaseFilter } from "@/features/positions/utils/vacancy-base";
import { getRecommendedCandidates } from "@/features/positions/utils/position-recommendations";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn, staggerContainer, staggerItem } from "@/lib/motion/presets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useDetailBreadcrumbLabel } from "@/hooks/use-detail-breadcrumb-label";

interface PositionDetailPageProps {
  positionId: string;
}

function Field({
  label,
  value,
  editing,
  onChange,
  type = "text",
}: {
  label: string;
  value: string | number;
  editing: boolean;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </Label>
      {editing ? (
        <Input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-xl"
        />
      ) : (
        <p className="text-sm font-medium leading-relaxed text-foreground">{value}</p>
      )}
    </div>
  );
}

function PositionDetailPage({ positionId }: PositionDetailPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("positions");
  const tLabels = useTranslations("common.labels");
  const tActions = useTranslations("common.actions");
  const tPriority = useTranslations("positions.priority");
  const tStatus = useTranslations("positions.status");
  const tAccess = useTranslations("positions.baseAccess");
  const tBases = useTranslations("candidateBases");
  const canEditPositions = usePermission("edit_positions");
  const positions = useScopedPositions();
  const { updateVacancy } = useWorkflowActions();
  const { candidates } = useCandidatesList();
  const { activeBase, activeBaseId, accessibleBases, setActiveBase } = useActiveBase();

  const stored = positions.find(
    (position) => position.id === positionId && vacancyMatchesBaseFilter(position, activeBase)
  );
  const liveStored = useMemo(
    () => (stored ? withDerivedHiredCount(stored, candidates) : null),
    [candidates, stored]
  );
  const [draft, setDraft] = useState<Position | null>(liveStored ?? null);
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingBases, setIsEditingBases] = useState(false);
  const [baseDraft, setBaseDraft] = useState<CandidateBaseId[]>([]);
  const [isSavingBases, setIsSavingBases] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const [keywordDraft, setKeywordDraft] = useState("");

  useDetailBreadcrumbLabel(pathname, draft?.name ?? liveStored?.name);

  useEffect(() => {
    if (liveStored) setDraft(liveStored);
  }, [liveStored]);

  if (!stored || !draft) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-20 text-center">
        <p className="text-lg font-semibold text-foreground">{t("notFound.title")}</p>
        <Button className="mt-4 rounded-xl" onClick={() => router.push(ROUTES.POSITIONS)}>
          {t("notFound.back")}
        </Button>
      </div>
    );
  }

  const liveDraft = withDerivedHiredCount(draft, candidates);
  const assignedCandidates = candidates.filter((c) => c.position === liveDraft.name);
  const recommendations = getRecommendedCandidates(liveDraft, candidates);
  const keywords = normalizeKeywords(liveDraft.keywords);
  const patch = (updates: Partial<Position>) =>
    setDraft((current) => (current ? { ...current, ...updates } : current));

  const currentBaseIds: CandidateBaseId[] = draft.baseIds?.length
    ? draft.baseIds.filter(isCandidateBaseId)
    : accessibleBases.map((base) => base.id);

  const toggleBase = (baseId: CandidateBaseId, checked: boolean) => {
    setBaseDraft((current) => {
      const next = checked
        ? [...new Set([...current, baseId])]
        : current.filter((id) => id !== baseId);

      return next.length > 0
        ? accessibleBases.filter((base) => next.includes(base.id)).map((base) => base.id)
        : current;
    });
  };

  const handleSaveBases = async () => {
    if (!canEditPositions || isSavingBases || baseDraft.length === 0) return;

    setIsSavingBases(true);
    try {
      await localPositionBaseApi.setBaseIds(positionId, baseDraft);
      updateVacancy(positionId, {
        baseIds: baseDraft,
        allowedRecruiterIds: draft.allowedRecruiterIds,
      });
      patch({ baseIds: baseDraft });
      setIsEditingBases(false);
      toast.success(tAccess("saved"));

      if (activeBaseId && !baseDraft.includes(activeBaseId)) {
        const nextBase = baseDraft.find((id) =>
          accessibleBases.some((base) => base.id === id)
        );
        if (nextBase) setActiveBase(nextBase);
        else router.push(ROUTES.POSITIONS);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : tAccess("failed"));
    } finally {
      setIsSavingBases(false);
    }
  };

  const addKeyword = () => {
    const next = normalizeKeywords([...keywords, keywordDraft]);
    setKeywordDraft("");
    patch({ keywords: next });
  };

  const removeKeyword = (tag: string) => {
    patch({ keywords: keywords.filter((keyword) => keyword !== tag) });
  };

  const handleSave = () => {
    if (!canEditPositions) {
      return;
    }
    updateVacancy(positionId, liveDraft);
    setIsEditing(false);
    toast.success(t("toast.saved"));
  };

  const handleCancel = () => {
    setDraft(liveStored);
    setIsEditing(false);
  };

  return (
    <TooltipProvider delay={200}>
      <motion.div
        className="mx-auto max-w-5xl space-y-7 pb-10"
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        variants={fadeIn}
      >
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 rounded-xl text-muted-foreground hover:text-foreground"
          render={<Link href={ROUTES.POSITIONS} />}
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
          {t("back")}
        </Button>

        <motion.div
          variants={staggerItem}
          className="flex flex-col gap-6 rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm md:flex-row md:items-start md:justify-between md:p-8"
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                {draft.name}
              </h1>
              <p className="text-sm font-medium text-muted-foreground">{draft.department}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PositionStatusBadge status={draft.status} size="sm" />
              <PositionPriorityBadge priority={draft.priority} size="sm" />
              {currentBaseIds.map((baseId) => (
                <Badge key={baseId} variant="secondary" size="sm">
                  {tBases(`names.${baseId}` as never)}
                </Badge>
              ))}
              {canEditPositions ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-xl"
                  onClick={() => {
                    setBaseDraft(currentBaseIds);
                    setIsEditingBases((value) => !value);
                  }}
                >
                  {tAccess("changeBases")}
                </Button>
              ) : null}
            </div>
            {isEditingBases && canEditPositions ? (
              <div className="space-y-3 rounded-xl border border-border/60 bg-background/40 p-4">
                <p className="text-sm font-medium text-foreground">{tAccess("bases")}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {accessibleBases.map((base) => (
                    <label
                      key={base.id}
                      className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground"
                    >
                      <Checkbox
                        checked={baseDraft.includes(base.id)}
                        disabled={baseDraft.length === 1 && baseDraft.includes(base.id)}
                        onCheckedChange={(checked) => toggleBase(base.id, checked === true)}
                      />
                      {tBases(`names.${base.id}` as never)}
                    </label>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-xl"
                    onClick={() => setIsEditingBases(false)}
                  >
                    {tActions("cancel")}
                  </Button>
                  <Button
                    size="sm"
                    className="rounded-xl"
                    disabled={isSavingBases || baseDraft.length === 0}
                    onClick={() => void handleSaveBases()}
                  >
                    {tActions("saveShort")}
                  </Button>
                </div>
              </div>
            ) : null}
            {!isEditing && (
              <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarIcon className="size-3.5" aria-hidden />
                {t("deadline", { date: formatPositionDeadline(draft.deadline) })}
              </p>
            )}
          </div>
          {canEditPositions && (
            <Button
              variant={isEditing ? "secondary" : "outline"}
              size="sm"
              className="shrink-0 rounded-xl"
              onClick={() => setIsEditing((v) => !v)}
            >
              <PencilIcon className="size-4" aria-hidden />
              {isEditing ? tActions("editing") : tActions("edit")}
            </Button>
          )}
        </motion.div>

        <motion.div
          className="grid gap-7 lg:grid-cols-2"
          variants={staggerContainer}
          initial={prefersReducedMotion ? false : "initial"}
          animate={prefersReducedMotion ? undefined : "animate"}
        >
          <motion.div variants={staggerItem}>
            <PositionSection title={t("sections.positionInfo")}>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label={tLabels("positionName")}
                  value={draft.name}
                  editing={isEditing}
                  onChange={(v) => patch({ name: v })}
                />

                {isEditing ? (
                  <DepartmentSelectField
                    label={tLabels("department")}
                    labelClassName="text-xs font-medium tracking-wide text-muted-foreground uppercase"
                    value={draft.department}
                    onValueChange={(v) => patch({ department: v })}
                  />
                ) : (
                  <Field
                    label={tLabels("department")}
                    value={draft.department}
                    editing={false}
                    onChange={() => undefined}
                  />
                )}

                <Field
                  label={tLabels("salaryFrom")}
                  value={draft.salaryFrom}
                  editing={isEditing}
                  type="number"
                  onChange={(v) => patch({ salaryFrom: Number(v) || 0 })}
                />
                <Field
                  label={tLabels("salaryTo")}
                  value={draft.salaryTo}
                  editing={isEditing}
                  type="number"
                  onChange={(v) => patch({ salaryTo: Number(v) || 0 })}
                />

                <div className="space-y-2">
                  <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {tLabels("currency")}
                  </Label>
                  {isEditing ? (
                    <Select
                      value={draft.currency}
                      onValueChange={(v) => v && patch({ currency: v })}
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm font-medium text-foreground">{draft.currency}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {tLabels("deadline")}
                  </Label>
                  {isEditing ? (
                    <PositionDatePicker
                      value={draft.deadline}
                      onChange={(v) => patch({ deadline: v })}
                    />
                  ) : (
                    <p className="text-sm font-medium text-foreground">
                      {formatPositionDeadline(draft.deadline)}
                    </p>
                  )}
                </div>

                <Field
                  label={tLabels("hiringGoal")}
                  value={draft.hiringGoal}
                  editing={isEditing}
                  type="number"
                  onChange={(v) => patch({ hiringGoal: Number(v) || 0 })}
                />
                <Field
                  label={tLabels("currentHired")}
                  value={liveDraft.currentHired}
                  editing={false}
                  onChange={() => undefined}
                />

                {isEditing ? (
                  <RecruiterSelectField
                    label={tLabels("recruiter")}
                    labelClassName="text-xs font-medium tracking-wide text-muted-foreground uppercase"
                    value={draft.recruiter}
                    onValueChange={(v) => patch({ recruiter: v })}
                  />
                ) : (
                  <Field
                    label={tLabels("recruiter")}
                    value={draft.recruiter}
                    editing={false}
                    onChange={() => undefined}
                  />
                )}

                {isEditing ? (
                  <HiringManagerSelectField
                    label={tLabels("hiringManager")}
                    labelClassName="text-xs font-medium tracking-wide text-muted-foreground uppercase"
                    value={draft.hiringManager}
                    onValueChange={(v) => patch({ hiringManager: v })}
                  />
                ) : (
                  <Field
                    label={tLabels("hiringManager")}
                    value={draft.hiringManager}
                    editing={false}
                    onChange={() => undefined}
                  />
                )}

                {isEditing && (
                  <div className="space-y-2 rounded-xl border border-border/60 bg-background/40 p-4 sm:col-span-2">
                    <p className="text-sm font-medium text-foreground">{tAccess("title")}</p>
                    <p className="text-xs text-muted-foreground">{tAccess("description")}</p>
                    <PositionAccessFields
                      baseIds={draft.baseIds}
                      allowedRecruiterIds={draft.allowedRecruiterIds}
                      onChange={(next) => patch(next)}
                    />
                  </div>
                )}
              </div>
            </PositionSection>
          </motion.div>

          <motion.div variants={staggerItem}>
            <PositionSection title={t("sections.statusPriority")}>
              <div className="grid gap-5">
                <div className="space-y-2">
                  <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {tLabels("status")}
                  </Label>
                  {isEditing ? (
                    <Select
                      value={draft.status}
                      onValueChange={(v) => v && patch({ status: v as PositionStatus })}
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">{tStatus("draft")}</SelectItem>
                        <SelectItem value="active">{tStatus("active")}</SelectItem>
                        <SelectItem value="paused">{tStatus("paused")}</SelectItem>
                        <SelectItem value="closed">{tStatus("closed")}</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <PositionStatusBadge status={draft.status} size="sm" />
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {tLabels("priority")}
                  </Label>
                  {isEditing ? (
                    <Select
                      value={draft.priority}
                      onValueChange={(v) => v && patch({ priority: v as PositionPriority })}
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="critical">{tPriority("critical")}</SelectItem>
                        <SelectItem value="high">{tPriority("high")}</SelectItem>
                        <SelectItem value="medium">{tPriority("medium")}</SelectItem>
                        <SelectItem value="low">{tPriority("low")}</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <PositionPriorityBadge priority={draft.priority} size="sm" />
                  )}
                </div>
              </div>
            </PositionSection>
          </motion.div>
        </motion.div>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(String(value))} className="gap-5">
          <TabsList className="h-10 w-full justify-start overflow-x-auto bg-muted/60 p-1 sm:w-auto">
            <TabsTrigger value="details" className="rounded-md px-4">
              {t("tabs.details")}
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="rounded-md px-4">
              {t("tabs.recommendations")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-0 space-y-7">
            <motion.div variants={staggerItem}>
              <PositionSection title={t("sections.description")}>
                {isEditing ? (
                  <Textarea
                    value={draft.description}
                    onChange={(e) => patch({ description: e.target.value })}
                    className="min-h-[120px] rounded-xl leading-relaxed"
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-foreground/90">{draft.description}</p>
                )}
              </PositionSection>
            </motion.div>

            <motion.div variants={staggerItem}>
              <PositionSection title={t("sections.requirements")}>
                {isEditing ? (
                  <Textarea
                    value={draft.requirements}
                    onChange={(e) => patch({ requirements: e.target.value })}
                    className="min-h-[120px] rounded-xl leading-relaxed"
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-foreground/90">{draft.requirements}</p>
                )}
              </PositionSection>
            </motion.div>

            <motion.div variants={staggerItem}>
              <PositionSection title={t("sections.keywords")}>
                <div className="flex flex-wrap items-center gap-2">
                  {keywords.length > 0 ? (
                    keywords.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs text-foreground"
                      >
                        {tag}
                        {isEditing ? (
                          <button
                            type="button"
                            aria-label={t("recommendations.removeKeyword", { tag })}
                            onClick={() => removeKeyword(tag)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <XIcon className="size-3" aria-hidden />
                          </button>
                        ) : null}
                      </span>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">{t("recommendations.empty")}</p>
                  )}
                </div>
                {isEditing ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Input
                      value={keywordDraft}
                      placeholder={t("keywordsPlaceholder")}
                      onChange={(event) => setKeywordDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addKeyword();
                        }
                      }}
                    />
                    <Button variant="outline" disabled={!keywordDraft.trim()} onClick={addKeyword}>
                      <PlusIcon className="size-4" aria-hidden />
                      {t("recommendations.addKeyword")}
                    </Button>
                  </div>
                ) : null}
              </PositionSection>
            </motion.div>

            <motion.div variants={staggerItem}>
              <PositionSection title={t("sections.notes")}>
                {isEditing ? (
                  <Textarea
                    value={draft.notes ?? ""}
                    onChange={(e) => patch({ notes: e.target.value })}
                    placeholder={t("notesPlaceholder")}
                    className="min-h-[96px] rounded-xl leading-relaxed"
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {draft.notes ?? t("noNotes")}
                  </p>
                )}
              </PositionSection>
            </motion.div>

            <motion.div variants={staggerItem}>
              <PositionSection title={t("sections.hiringProgress")}>
                <PositionHiringProgress position={liveDraft} />
              </PositionSection>
            </motion.div>

            <motion.div variants={staggerItem}>
              <PositionSection
                title={t("sections.candidates")}
                description={t("sections.candidatesDescription", {
                  count: assignedCandidates.length,
                })}
              >
                <PositionCandidatesSection candidates={assignedCandidates} />
              </PositionSection>
            </motion.div>
          </TabsContent>

          <TabsContent value="recommendations" className="mt-0">
            <PositionRecommendationsSection recommendations={recommendations} />
          </TabsContent>
        </Tabs>

        {isEditing && activeTab === "details" && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "sticky bottom-4 flex justify-end gap-2 rounded-2xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur-md"
            )}
          >
            <Button variant="outline" className="rounded-xl" onClick={handleCancel}>
              {tActions("cancel")}
            </Button>
            <Button className="rounded-xl" onClick={handleSave}>
              {tActions("saveShort")}
            </Button>
          </motion.div>
        )}
      </motion.div>
    </TooltipProvider>
  );
}

export { PositionDetailPage };
