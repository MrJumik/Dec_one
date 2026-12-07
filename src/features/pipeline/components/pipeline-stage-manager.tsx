"use client";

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
import { GripVerticalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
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
import type {
  PipelineStageDefinition,
} from "@/features/pipeline/types/pipeline-stage.types";
import { cn } from "@/lib/utils";

interface PipelineStageManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  baseId: string;
  stages: readonly PipelineStageDefinition[];
  onSave: (stages: readonly PipelineStageDefinition[]) => Promise<void>;
  isSaving?: boolean;
}

interface SortableStageRowProps {
  stage: PipelineStageDefinition;
  onLabelChange: (id: string, label: string) => void;
  onToggleActive: (id: string) => void;
}

function SortableStageRow({
  stage,
  onLabelChange,
  onToggleActive,
}: SortableStageRowProps) {
  const t = useTranslations("pipeline.stageManager");
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: stage.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 rounded-lg border border-border bg-background p-2",
        isDragging && "opacity-70",
        !stage.isActive && "opacity-60"
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={t("reorderHint")}
        className="cursor-grab rounded-md p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing"
      >
        <GripVerticalIcon className="size-4" aria-hidden />
      </button>
      <Input
        value={stage.label}
        onChange={(event) => onLabelChange(stage.id, event.target.value)}
        aria-label={t("rename")}
        className="h-8 flex-1 rounded-lg border-border bg-card"
      />
      <Badge variant={stage.isActive ? "secondary" : "outline"} size="sm">
        {stage.isActive ? t("active") : t("inactive")}
      </Badge>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onToggleActive(stage.id)}
      >
        {stage.isActive ? t("deactivate") : t("activate")}
      </Button>
    </div>
  );
}

function withOrder(stages: readonly PipelineStageDefinition[]): PipelineStageDefinition[] {
  return stages.map((stage, index) => ({ ...stage, sortOrder: index }));
}

function PipelineStageManager({
  open,
  onOpenChange,
  baseId,
  stages,
  onSave,
  isSaving = false,
}: PipelineStageManagerProps) {
  const t = useTranslations("pipeline.stageManager");
  const tCommon = useTranslations("common.actions");
  const [draft, setDraft] = useState<PipelineStageDefinition[]>(() => withOrder(stages));
  const [newLabel, setNewLabel] = useState("");
  const [pendingDeactivateId, setPendingDeactivateId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (open) setDraft(withOrder(stages));
  }, [open, stages]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setDraft((current) => {
      const from = current.findIndex((stage) => stage.id === active.id);
      const to = current.findIndex((stage) => stage.id === over.id);
      if (from < 0 || to < 0) return current;
      return withOrder(arrayMove(current, from, to));
    });
  };

  const handleLabelChange = (id: string, label: string) => {
    setDraft((current) =>
      current.map((stage) => (stage.id === id ? { ...stage, label } : stage))
    );
  };

  const handleToggleActive = (id: string) => {
    const stage = draft.find((entry) => entry.id === id);
    if (!stage) return;
    if (stage.isActive) {
      setPendingDeactivateId(id);
      return;
    }
    setDraft((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, isActive: true } : entry))
    );
  };

  const confirmDeactivate = () => {
    if (!pendingDeactivateId) return;
    setDraft((current) =>
      current.map((stage) =>
        stage.id === pendingDeactivateId ? { ...stage, isActive: false } : stage
      )
    );
    setPendingDeactivateId(null);
  };

  const handleAdd = () => {
    const label = newLabel.trim();
    if (!label) {
      toast.error(t("nameRequired"));
      return;
    }

    setDraft((current) => [
      ...current,
      {
        id: `custom_${crypto.randomUUID()}`,
        baseId,
        label,
        sortOrder: current.length,
        isActive: true,
        category: "custom",
      },
    ]);
    setNewLabel("");
  };

  const handleSave = async () => {
    const invalid = draft.find((stage) => !stage.label.trim());
    if (invalid) {
      toast.error(t("nameRequired"));
      return;
    }

    try {
      await onSave(withOrder(draft));
      toast.success(t("toastSaved"));
      onOpenChange(false);
    } catch {
      toast.error(t("toastFailed"));
    }
  };

  const handleCancel = () => {
    setDraft(withOrder(stages));
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>

          <p className="text-xs text-muted-foreground">{t("reorderHint")}</p>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={draft.map((stage) => stage.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
                {draft.map((stage) => (
                  <SortableStageRow
                    key={stage.id}
                    stage={stage}
                    onLabelChange={handleLabelChange}
                    onToggleActive={handleToggleActive}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <div className="flex items-center gap-2">
            <Input
              value={newLabel}
              onChange={(event) => setNewLabel(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") handleAdd();
              }}
              placeholder={t("namePlaceholder")}
              aria-label={t("namePlaceholder")}
              className="h-9 flex-1 rounded-lg border-border bg-card"
            />
            <Button type="button" variant="outline" size="sm" onClick={handleAdd}>
              {t("add")}
            </Button>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancel}>
              {tCommon("cancel")}
            </Button>
            <Button type="button" onClick={() => void handleSave()} disabled={isSaving}>
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(pendingDeactivateId)} onOpenChange={(value) => {
        if (!value) setPendingDeactivateId(null);
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("deactivate")}</DialogTitle>
            <DialogDescription>{t("archiveConfirm")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingDeactivateId(null)}>
              {tCommon("cancel")}
            </Button>
            <Button type="button" variant="destructive" onClick={confirmDeactivate}>
              {tCommon("confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export { PipelineStageManager };
