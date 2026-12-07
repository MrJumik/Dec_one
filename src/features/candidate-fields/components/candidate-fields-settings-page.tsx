"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ConfirmationModal } from "@/components/shared/confirmation-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RoleGuard } from "@/features/auth/guards/role-guard";
import { CandidateFieldEditorDrawer } from "@/features/candidate-fields/components/candidate-field-editor-drawer";
import { useCandidateFieldsAdmin } from "@/features/candidate-fields/hooks/use-candidate-fields";
import type { CandidateFieldDefinition } from "@/features/candidate-fields/types/candidate-fields.types";
import { fadeIn } from "@/lib/motion/presets";
import { ROUTES } from "@/lib/constants/routes";

function CandidateFieldsSettingsPage() {
  const t = useTranslations("candidateFields.settings");
  const tSections = useTranslations("candidateFields.sections");
  const tTypes = useTranslations("candidateFields.types");
  const tCommon = useTranslations("common.actions");
  const prefersReducedMotion = useReducedMotion();

  const {
    fields,
    rules,
    addField,
    updateField,
    deleteField,
    reorderFields,
    toggleFieldEnabled,
    toggleFieldVisible,
    toggleRuleEnabled,
    resetFields,
    resetRules,
  } = useCandidateFieldsAdmin();

  const managedFields = useMemo(
    () => fields.filter((field) => field.key !== "risk"),
    [fields]
  );
  const managedRules = useMemo(
    () =>
      rules.filter(
        (rule) => rule.outcome.type !== "set_risk" && rule.outcome.type !== "add_risk_reason"
      ),
    [rules]
  );

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingField, setEditingField] = useState<CandidateFieldDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CandidateFieldDefinition | null>(null);

  const orderedFieldIds = useMemo(() => fields.map((field) => field.id), [fields]);

  const moveField = (id: string, direction: "up" | "down") => {
    const index = orderedFieldIds.indexOf(id);
    if (index === -1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= orderedFieldIds.length) return;

    const next = [...orderedFieldIds];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    reorderFields(next);
  };

  const handleCreate = () => {
    setEditingField(null);
    setEditorOpen(true);
  };

  const handleEdit = (field: CandidateFieldDefinition) => {
    setEditingField(field);
    setEditorOpen(true);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteField(deleteTarget.id);
    setDeleteTarget(null);
    toast.success(t("toast.deleted", { name: deleteTarget.name }));
  };

  return (
    <RoleGuard roles={["admin"]} deniedTitle={t("access.title")} deniedDescription={t("access.description")}>
      <motion.div
        className="mx-auto max-w-6xl space-y-8"
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        variants={fadeIn}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href={ROUTES.SETTINGS}
              className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronLeftIcon className="size-4" />
              {t("backToSettings")}
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => resetFields()}>
              {t("actions.resetFields")}
            </Button>
            <Button className="rounded-xl" onClick={handleCreate}>
              <PlusIcon className="size-4" />
              {t("actions.addField")}
            </Button>
          </div>
        </div>

        <section className="rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm">
          <div className="border-b border-border/80 px-6 py-5">
            <h2 className="text-lg font-semibold text-foreground">{t("fieldsSection.title")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("fieldsSection.description")}</p>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[52px]" />
                <TableHead>{t("table.name")}</TableHead>
                <TableHead>{t("table.key")}</TableHead>
                <TableHead>{t("table.type")}</TableHead>
                <TableHead>{t("table.section")}</TableHead>
                <TableHead>{t("table.enabled")}</TableHead>
                <TableHead>{t("table.visible")}</TableHead>
                <TableHead className="text-right">{t("table.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {managedFields.map((field) => {
                const index = orderedFieldIds.indexOf(field.id);

                return (
                <TableRow key={field.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 rounded-lg"
                        disabled={index === 0}
                        onClick={() => moveField(field.id, "up")}
                        aria-label={t("actions.moveUp")}
                      >
                        <ArrowUpIcon className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 rounded-lg"
                        disabled={index === orderedFieldIds.length - 1}
                        onClick={() => moveField(field.id, "down")}
                        aria-label={t("actions.moveDown")}
                      >
                        <ArrowDownIcon className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{field.name}</span>
                      {field.isSystem ? (
                        <Badge variant="secondary" className="rounded-lg text-[10px]">
                          {t("badges.system")}
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{field.key}</TableCell>
                  <TableCell>{tTypes(field.type)}</TableCell>
                  <TableCell>{tSections(field.section)}</TableCell>
                  <TableCell>
                    <Switch
                      checked={field.enabled}
                      onCheckedChange={() => toggleFieldEnabled(field.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={field.visible}
                      onCheckedChange={() => toggleFieldVisible(field.id)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-lg"
                        onClick={() => handleEdit(field)}
                        aria-label={tCommon("edit")}
                      >
                        <PencilIcon className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-lg text-destructive hover:text-destructive"
                        disabled={field.isSystem}
                        onClick={() => setDeleteTarget(field)}
                        aria-label={tCommon("close")}
                      >
                        <Trash2Icon className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
              })}
            </TableBody>
          </Table>
        </section>

        <section className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">{t("rulesSection.title")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("rulesSection.description")}</p>
            </div>
            <Button variant="outline" className="rounded-xl" onClick={() => resetRules()}>
              {t("actions.resetRules")}
            </Button>
          </div>

          <div className="space-y-3">
            {managedRules.map((rule) => {
              const field = fields.find((entry) => entry.key === rule.fieldKey);
              return (
                <div
                  key={rule.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/70 bg-background/40 p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{rule.name}</p>
                      {!rule.enabled ? (
                        <Badge variant="outline" className="rounded-lg">
                          {t("badges.disabled")}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {field?.name ?? rule.fieldKey} → {rule.outcome.message}
                    </p>
                  </div>
                  <Switch
                    checked={rule.enabled}
                    onCheckedChange={() => toggleRuleEnabled(rule.id)}
                  />
                </div>
              );
            })}
          </div>
        </section>

        <CandidateFieldEditorDrawer
          open={editorOpen}
          onOpenChange={setEditorOpen}
          field={editingField}
          onSubmit={(input) => {
            addField(input);
            toast.success(t("toast.created", { name: input.name }));
          }}
          onUpdate={(id, input) => {
            updateField(id, input);
            toast.success(t("toast.updated", { name: input.name }));
          }}
        />

        <ConfirmationModal
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          title={t("delete.title")}
          description={t("delete.description", { name: deleteTarget?.name ?? "" })}
          confirmLabel={tCommon("confirm")}
          cancelLabel={tCommon("cancel")}
          onConfirm={handleDelete}
          variant="destructive"
        />
      </motion.div>
    </RoleGuard>
  );
}

export { CandidateFieldsSettingsPage };
