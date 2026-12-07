"use client";

import { useState } from "react";
import { PlusIcon, XIcon } from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import type {
  CandidateFieldDefinition,
  CandidateFieldFormValues,
  CandidateFieldValue,
} from "@/features/candidate-fields/types/candidate-fields.types";
import { cn } from "@/lib/utils";

interface DynamicFieldRendererProps {
  field: CandidateFieldDefinition;
  value: CandidateFieldValue;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  onChange: (value: CandidateFieldValue) => void;
  stageLabel?: (value: string) => string;
  riskLabel?: (value: string) => string;
  labelText?: string;
  descriptionText?: string;
  placeholderText?: string;
  optionLabels?: Record<string, (value: string) => string>;
  hideRequiredMark?: boolean;
  hideDescription?: boolean;
}

function ReadOnlyValue({
  field,
  value,
  stageLabel,
  riskLabel,
  optionLabels,
}: {
  field: CandidateFieldDefinition;
  value: CandidateFieldValue;
  stageLabel?: (value: string) => string;
  riskLabel?: (value: string) => string;
  optionLabels?: Record<string, (value: string) => string>;
}) {
  const optionLabel = (option: string) => {
    let label = option;
    if (field.key === "stage" && stageLabel) label = stageLabel(option);
    if (field.key === "risk" && riskLabel) label = riskLabel(option);
    return optionLabels?.[field.key] ? optionLabels[field.key](label) : label;
  };

  if (field.type === "checkbox") {
    return <p className="text-sm font-medium text-foreground">{value ? "Yes" : "No"}</p>;
  }

  if (field.type === "multi_select") {
    const items = Array.isArray(value) ? value.map(String) : [];
    const labels = items.map(optionLabel);
    return (
      <p className="text-sm font-medium text-foreground">
        {labels.length > 0 ? labels.join(", ") : "—"}
      </p>
    );
  }

  if (field.type === "select") {
    const raw = value === "" || value == null ? "" : String(value);
    return <p className="text-sm font-medium text-foreground">{raw ? optionLabel(raw) : "—"}</p>;
  }

  return <p className="text-sm font-medium text-foreground">{value === "" || value == null ? "—" : String(value)}</p>;
}

function DynamicFieldRenderer({
  field,
  value,
  error,
  disabled = false,
  readOnly = false,
  onChange,
  stageLabel,
  riskLabel,
  labelText,
  descriptionText,
  placeholderText,
  optionLabels,
  hideRequiredMark = false,
  hideDescription = false,
}: DynamicFieldRendererProps) {
  const [tagDraft, setTagDraft] = useState("");

  if (readOnly) {
    return (
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">{labelText ?? field.name}</Label>
        {!hideDescription && (descriptionText ?? field.description) ? (
          <p className="text-xs text-muted-foreground">{descriptionText ?? field.description}</p>
        ) : null}
        <ReadOnlyValue
          field={field}
          value={value}
          stageLabel={stageLabel}
          riskLabel={riskLabel}
          optionLabels={optionLabels}
        />
      </div>
    );
  }

  const label = (
    <div className="space-y-1">
      <Label className="text-sm font-medium text-foreground">
        {labelText ?? field.name}
        {field.required && !hideRequiredMark ? <span className="text-destructive"> *</span> : null}
      </Label>
      {!hideDescription && (descriptionText ?? field.description) ? (
        <p className="text-xs text-muted-foreground">{descriptionText ?? field.description}</p>
      ) : null}
    </div>
  );

  const commonClass = cn("rounded-xl", error && "border-destructive");

  let control: React.ReactNode;

  switch (field.type) {
    case "textarea":
      control = (
        <Textarea
          value={String(value ?? "")}
          placeholder={placeholderText ?? field.placeholder}
          disabled={disabled}
          className={cn("min-h-[96px]", commonClass)}
          onChange={(event) => onChange(event.target.value)}
        />
      );
      break;
    case "number":
      control = (
        <Input
          type="number"
          value={value === undefined || value === null ? "" : String(value)}
          placeholder={placeholderText ?? field.placeholder}
          disabled={disabled}
          className={commonClass}
          onChange={(event) => onChange(Number(event.target.value) || 0)}
        />
      );
      break;
    case "email":
      control = (
        <Input
          type="email"
          value={String(value ?? "")}
          placeholder={placeholderText ?? field.placeholder}
          disabled={disabled}
          className={commonClass}
          onChange={(event) => onChange(event.target.value)}
        />
      );
      break;
    case "phone":
    case "text":
    case "url":
      control = (
        <Input
          type={field.type === "phone" ? "tel" : field.type === "url" ? "url" : "text"}
          value={String(value ?? "")}
          placeholder={placeholderText ?? field.placeholder}
          disabled={disabled}
          className={commonClass}
          onChange={(event) => onChange(event.target.value)}
        />
      );
      break;
    case "date":
      control = (
        <Input
          type="date"
          value={String(value ?? "")}
          disabled={disabled}
          className={commonClass}
          onChange={(event) => onChange(event.target.value)}
        />
      );
      break;
    case "checkbox":
      control = (
        <label className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/40 px-3 py-2.5">
          <Checkbox
            checked={value === true}
            disabled={disabled}
            onCheckedChange={(checked) => onChange(checked === true)}
          />
          <span className="text-sm text-foreground">
            {labelText ?? placeholderText ?? field.placeholder ?? field.name}
          </span>
        </label>
      );
      break;
    case "tags": {
      const selected = Array.isArray(value) ? value : [];

      const addTag = () => {
        const tag = tagDraft.trim();
        if (!tag || selected.some((entry) => entry.toLocaleLowerCase() === tag.toLocaleLowerCase())) {
          setTagDraft("");
          return;
        }
        onChange([...selected, tag]);
        setTagDraft("");
      };

      control = (
        <div className="space-y-2 rounded-xl border border-border/60 bg-card/40 p-3">
          {selected.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {selected.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs text-foreground"
                >
                  {tag}
                  <button
                    type="button"
                    aria-label={`Remove ${tag}`}
                    disabled={disabled}
                    onClick={() => onChange(selected.filter((entry) => entry !== tag))}
                    className="rounded-full text-muted-foreground hover:text-destructive"
                  >
                    <XIcon className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
          <div className="flex gap-2">
            <Input
              value={tagDraft}
              disabled={disabled}
              placeholder={placeholderText ?? field.placeholder}
              onChange={(event) => setTagDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag();
                }
              }}
            />
            <Button type="button" variant="outline" onClick={addTag} disabled={disabled}>
              <PlusIcon className="size-4" />
            </Button>
          </div>
        </div>
      );
      break;
    }
    case "select":
    case "multi_select":
      if (field.type === "multi_select") {
        const selected = Array.isArray(value) ? value : [];
        control = (
          <div className="space-y-2 rounded-xl border border-border/60 bg-card/40 p-3">
            {(field.options ?? []).map((option) => (
              <label key={option} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={selected.includes(option)}
                  disabled={disabled}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      onChange([...selected, option]);
                      return;
                    }
                    onChange(selected.filter((item) => item !== option));
                  }}
                />
                <span>{optionLabels?.[field.key] ? optionLabels[field.key](option) : option}</span>
              </label>
            ))}
          </div>
        );
        break;
      }

      const selectPlaceholder = placeholderText ?? field.placeholder;
      const optionLabel = (option: string) => {
        let labelText = option;
        if (field.key === "stage" && stageLabel) labelText = stageLabel(option);
        if (field.key === "risk" && riskLabel) labelText = riskLabel(option);
        return optionLabels?.[field.key] ? optionLabels[field.key](labelText) : labelText;
      };

      control = (
        <Select
          value={String(value ?? "")}
          onValueChange={(next) => next && onChange(next)}
          disabled={disabled}
        >
          <SelectTrigger className={cn("w-full", commonClass)}>
            <SelectValue placeholder={selectPlaceholder}>
              {(selected) => (selected ? optionLabel(String(selected)) : selectPlaceholder)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((option) => (
              <SelectItem key={option} value={option}>
                {optionLabel(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
      break;
    default:
      control = null;
  }

  return (
    <div className="space-y-1.5">
      {field.type !== "checkbox" ? label : null}
      {control}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export { DynamicFieldRenderer };
export type { CandidateFieldFormValues };
