"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MultiSelect } from "@/components/shared/multi-select";
import { ANALYTICS_DIMENSIONS } from "@/features/analytics/constants/analytics-report-defaults";
import type { AnalyticsFilterState, AnalyticsTemplate, AnalyticsTemplateConfig } from "@/features/analytics/types/report.types";
import type { AnalyticsDimension } from "@/features/analytics/types/analytics.types";

interface AnalyticsReportBuilderProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templates: AnalyticsTemplate[];
  currentTemplate: AnalyticsTemplate | null;
  config: AnalyticsTemplateConfig;
  filters: AnalyticsFilterState;
  metrics: readonly { metricId: string; label: string }[];
  canSave: boolean;
  canDelete: boolean;
  labels: {
    metric: (id: string) => string;
    dimension: (dimension: string) => string;
  };
  chartTypeLabels: Record<"bar" | "pie" | "line", string>;
  onApplyConfig: (config: AnalyticsTemplateConfig) => void;
  onSelectTemplate: (template: AnalyticsTemplate | null) => void;
  onSave: (input: { name: string; config: AnalyticsTemplateConfig; visibility: "personal" | "shared" }) => void;
  onDelete: (id: string) => void;
  isSaving?: boolean;
}

export function AnalyticsReportBuilder({
  open,
  onOpenChange,
  templates,
  currentTemplate,
  config,
  filters,
  metrics,
  canSave,
  canDelete,
  labels,
  chartTypeLabels,
  onApplyConfig,
  onSelectTemplate,
  onSave,
  onDelete,
  isSaving,
}: AnalyticsReportBuilderProps) {
  const t = useTranslations("analyticsPage");
  const [name, setName] = useState(currentTemplate?.name ?? "");
  const [draft, setDraft] = useState<AnalyticsTemplateConfig>(config);
  const [visibility, setVisibility] = useState<AnalyticsTemplate["visibility"]>(
    currentTemplate?.visibility ?? "personal"
  );

  useEffect(() => {
    if (!open) return;
    setName(currentTemplate?.name ?? "");
    setDraft({ ...config, filters: { ...filters } });
    setVisibility(currentTemplate?.visibility ?? "personal");
  }, [config, currentTemplate, filters, open]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const metricOptions = useMemo(
    () => metrics.map((metric) => ({ value: metric.metricId, label: metric.label })),
    [metrics]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = draft.columnOrder.indexOf(active.id as AnalyticsDimension);
    const newIndex = draft.columnOrder.indexOf(over.id as AnalyticsDimension);
    if (oldIndex < 0 || newIndex < 0) return;
    setDraft((current) => ({
      ...current,
      columnOrder: arrayMove([...current.columnOrder], oldIndex, newIndex),
    }));
  };

  const applyDraft = (next: AnalyticsTemplateConfig) => {
    setDraft(next);
    onApplyConfig({ ...next, filters });
  };

  const handleSave = () => {
    if (!name.trim() || !canSave) return;
    onSave({ name: name.trim(), config: { ...draft, filters }, visibility });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("report.title")}</DialogTitle>
          <DialogDescription>{t("report.selectTemplate")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {templates.length > 0 ? (
            <ul className="space-y-2">
              {templates.map((template) => (
                <li
                  key={template.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-2"
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 flex-col items-start text-left"
                    onClick={() => {
                      onSelectTemplate(template);
                      setName(template.name);
                      setDraft(template.config);
                      setVisibility(template.visibility);
                      onApplyConfig({
                        ...template.config,
                        filters: { ...filters, ...(template.config.filters ?? {}) },
                      });
                    }}
                  >
                    <span className="truncate text-sm font-medium">{template.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {template.visibility === "shared" ? t("report.shared") : t("report.personal")}
                    </span>
                  </button>
                  {canDelete && (template.canEdit ?? true) ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("report.delete")}
                      onClick={() => onDelete(template.id)}
                    >
                      <Trash2Icon className="size-4" />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              {t("report.empty")}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="analytics-template-name">{t("report.name")}</Label>
              <Input
                id="analytics-template-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t("report.name")}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("report.grouping")}</Label>
              <Select
                value={draft.grouping}
                onValueChange={(value) => {
                  if (value) applyDraft({ ...draft, grouping: value as AnalyticsDimension });
                }}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue>{labels.dimension(draft.grouping)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ANALYTICS_DIMENSIONS.map((dimension) => (
                    <SelectItem key={dimension} value={dimension}>
                      {labels.dimension(dimension)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("report.chartType")}</Label>
              <Select
                value={draft.chartType}
                onValueChange={(value) => {
                  if (value) {
                    applyDraft({ ...draft, chartType: value as "bar" | "pie" | "line" });
                  }
                }}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue>{chartTypeLabels[draft.chartType]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(chartTypeLabels) as Array<"bar" | "pie" | "line">).map((type) => (
                    <SelectItem key={type} value={type}>
                      {chartTypeLabels[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("report.personal")}</Label>
              <Select
                value={visibility}
                onValueChange={(value) => {
                  if (value) setVisibility(value as AnalyticsTemplate["visibility"]);
                }}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue>
                    {visibility === "shared" ? t("report.shared") : t("report.personal")}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal">{t("report.personal")}</SelectItem>
                  <SelectItem value="shared">{t("report.shared")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("report.metrics")}</Label>
            <MultiSelect
              options={metricOptions}
              value={draft.metricIds}
              onChange={(metricIds) => applyDraft({ ...draft, metricIds })}
              placeholder={t("report.metrics")}
              label=""
              maxDisplay={4}
            />
          </div>

          <div className="space-y-2">
            <Label>{t("breakdown.dimension")}</Label>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={draft.columnOrder} strategy={verticalListSortingStrategy}>
                <ul className="space-y-1">
                  {draft.columnOrder.map((dimension) => (
                    <SortableDimensionRow
                      key={dimension}
                      dimension={dimension}
                      label={labels.dimension(dimension)}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setName("");
              setDraft({ ...draft, metricIds: [] });
              onSelectTemplate(null);
            }}
          >
            {t("report.new")}
          </Button>
          <Button type="button" disabled={!canSave || !name.trim() || isSaving} onClick={handleSave}>
            {currentTemplate ? t("report.update") : t("report.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface SortableDimensionRowProps {
  dimension: AnalyticsDimension;
  label: string;
}

function SortableDimensionRow({ dimension, label }: SortableDimensionRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: dimension });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-2 py-1.5"
    >
      <button
        type="button"
        className="cursor-grab rounded-md p-1 text-muted-foreground hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={label}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-4" />
      </button>
      <span className="text-sm">{label}</span>
    </li>
  );
}
