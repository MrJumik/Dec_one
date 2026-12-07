"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
  CANDIDATE_FIELD_SECTIONS,
  CANDIDATE_FIELD_TYPES,
  type CandidateFieldDefinition,
  type CandidateFieldSection,
  type CandidateFieldType,
  type CreateCandidateFieldInput,
} from "@/features/candidate-fields/types/candidate-fields.types";
import { slugifyFieldKey } from "@/features/candidate-fields/utils/field-validation";
import type { Role } from "@/features/auth/types/auth.types";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { useAccessControlStore } from "@/lib/access-control/store";

interface CandidateFieldEditorDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  field?: CandidateFieldDefinition | null;
  onSubmit: (input: CreateCandidateFieldInput) => void;
  onUpdate?: (id: string, input: CreateCandidateFieldInput) => void;
}

const FALLBACK_ROLES: Role[] = ["admin", "team_lead", "recruiter", "hiring_manager"];

function RoleOptionLabel({ role }: { role: Role }) {
  const label = useRoleLabel(role);
  return <>{label ?? role}</>;
}

function getDefaults(
  field?: CandidateFieldDefinition | null,
  roles: Role[] = FALLBACK_ROLES
): CreateCandidateFieldInput {
  if (field) {
    return {
      name: field.name,
      key: field.key,
      type: field.type,
      placeholder: field.placeholder,
      description: field.description,
      required: field.required,
      visible: field.visible,
      searchable: field.searchable,
      filterable: field.filterable,
      defaultValue: field.defaultValue,
      section: field.section,
      roleVisibility: field.roleVisibility,
      options: field.options,
    };
  }

  return {
    name: "",
    key: "",
    type: "text",
    placeholder: "",
    description: "",
    required: false,
    visible: true,
    searchable: false,
    filterable: false,
    section: "custom",
    roleVisibility: [...roles],
    options: [],
  };
}

function CandidateFieldEditorDrawer({
  open,
  onOpenChange,
  field,
  onSubmit,
  onUpdate,
}: CandidateFieldEditorDrawerProps) {
  const t = useTranslations("candidateFields.settings.editor");
  const tSections = useTranslations("candidateFields.sections");
  const tTypes = useTranslations("candidateFields.types");
  const tActions = useTranslations("common.actions");

  const roleRecords = useAccessControlStore((state) => state.roles);
  const availableRoles = useMemo(
    () => roleRecords.filter((role) => role.status === "active").map((role) => role.id),
    [roleRecords]
  );

  const isEditing = Boolean(field);
  const [draft, setDraft] = useState<CreateCandidateFieldInput>(() =>
    getDefaults(field, availableRoles)
  );
  const [optionsText, setOptionsText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      const defaults = getDefaults(field, availableRoles);
      setDraft(defaults);
      setOptionsText((defaults.options ?? []).join("\n"));
    }
  }, [availableRoles, field, open]);

  const needsOptions = draft.type === "select" || draft.type === "multi_select";

  const handleNameChange = (name: string) => {
    setDraft((current) => ({
      ...current,
      name,
      key: field?.isSystem ? current.key : current.key || slugifyFieldKey(name),
    }));
  };

  const toggleRole = (role: Role) => {
    setDraft((current) => {
      const roles = current.roleVisibility ?? [...availableRoles];
      const next = roles.includes(role) ? roles.filter((r) => r !== role) : [...roles, role];
      return { ...current, roleVisibility: next.length > 0 ? next : roles };
    });
  };

  const handleSubmit = async () => {
    if (!draft.name.trim()) {
      toast.error(t("validation.nameRequired"));
      return;
    }

    if (!draft.key.trim()) {
      toast.error(t("validation.keyRequired"));
      return;
    }

    if (needsOptions && !optionsText.trim()) {
      toast.error(t("validation.optionsRequired"));
      return;
    }

    const input: CreateCandidateFieldInput = {
      ...draft,
      options: needsOptions
        ? optionsText
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
        : undefined,
    };

    setIsSubmitting(true);
    try {
      if (isEditing && field && onUpdate) {
        onUpdate(field.id, input);
      } else {
        onSubmit(input);
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("validation.saveFailed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" showCloseButton className="w-full border-border bg-card p-0 sm:max-w-[520px]">
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <SheetTitle className="text-lg font-semibold">
            {isEditing ? t("editTitle") : t("createTitle")}
          </SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground">
            {isEditing ? t("editDescription") : t("createDescription")}
          </SheetDescription>
        </SheetHeader>

        <div className="flex h-[calc(100%-5rem)] flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div className="space-y-1.5">
              <Label>{t("fields.name")}</Label>
              <Input
                value={draft.name}
                onChange={(event) => handleNameChange(event.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("fields.key")}</Label>
              <Input
                value={draft.key}
                onChange={(event) => setDraft({ ...draft, key: event.target.value })}
                disabled={field?.isSystem}
                className="rounded-xl font-mono text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("fields.type")}</Label>
                <Select
                  value={draft.type}
                  onValueChange={(value) =>
                    value && setDraft({ ...draft, type: value as CandidateFieldType })
                  }
                  disabled={field?.isSystem}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CANDIDATE_FIELD_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {tTypes(type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>{t("fields.section")}</Label>
                <Select
                  value={draft.section}
                  onValueChange={(value) =>
                    value && setDraft({ ...draft, section: value as CandidateFieldSection })
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CANDIDATE_FIELD_SECTIONS.map((section) => (
                      <SelectItem key={section} value={section}>
                        {tSections(section)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("fields.placeholder")}</Label>
              <Input
                value={draft.placeholder ?? ""}
                onChange={(event) => setDraft({ ...draft, placeholder: event.target.value })}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("fields.description")}</Label>
              <Textarea
                value={draft.description ?? ""}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                className="min-h-[80px] rounded-xl"
              />
            </div>

            {needsOptions ? (
              <div className="space-y-1.5">
                <Label>{t("fields.options")}</Label>
                <Textarea
                  value={optionsText}
                  onChange={(event) => setOptionsText(event.target.value)}
                  placeholder={t("fields.optionsPlaceholder")}
                  className="min-h-[120px] rounded-xl font-mono text-sm"
                />
              </div>
            ) : null}

            <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">{t("fields.flags")}</p>
              {(
                [
                  ["required", draft.required],
                  ["visible", draft.visible],
                  ["searchable", draft.searchable],
                  ["filterable", draft.filterable],
                ] as const
              ).map(([key, checked]) => (
                <label key={key} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(value) =>
                      setDraft({ ...draft, [key]: value === true })
                    }
                  />
                  <span>{t(`fields.${key}`)}</span>
                </label>
              ))}
            </div>

            <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">{t("fields.roleVisibility")}</p>
              {availableRoles.map((role) => (
                <label key={role} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={draft.roleVisibility?.includes(role) ?? false}
                    onCheckedChange={() => toggleRole(role)}
                  />
                  <span><RoleOptionLabel role={role} /></span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {tActions("cancel")}
            </Button>
            <Button className="rounded-xl" onClick={() => void handleSubmit()} disabled={isSubmitting}>
              {isSubmitting ? <Spinner size="sm" className="text-primary-foreground" /> : null}
              {isEditing ? tActions("saveShort") : tActions("create")}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export { CandidateFieldEditorDrawer };
