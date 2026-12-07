"use client"

import * as React from "react"
import { ChevronDownIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface MultiSelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface MultiSelectProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  label?: string
  maxDisplay?: number
  className?: string
  disabled?: boolean
}

function MultiSelect({
  options,
  value,
  onChange,
  placeholder = "Select items",
  label,
  maxDisplay = 2,
  className,
  disabled = false,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false)

  const toggle = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue))
    } else {
      onChange([...value, optionValue])
    }
  }

  const selectedLabels = options
    .filter((o) => value.includes(o.value))
    .map((o) => o.label)

  const displayText =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= maxDisplay
        ? selectedLabels.join(", ")
        : `${selectedLabels.slice(0, maxDisplay).join(", ")} +${selectedLabels.length - maxDisplay}`

  return (
    <div className={cn("space-y-2", className)}>
      {label && <Label>{label}</Label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="secondary"
              role="combobox"
              aria-expanded={open}
              disabled={disabled}
              className="h-10 w-full justify-between font-normal"
            />
          }
        >
          <span className={cn(value.length === 0 && "text-muted-foreground")}>
            {displayText}
          </span>
          <ChevronDownIcon className="size-4 shrink-0 opacity-50" />
        </PopoverTrigger>
        <PopoverContent className="w-[var(--anchor-width)] p-2" align="start">
          <div className="max-h-60 space-y-1 overflow-y-auto">
            {options.map((option) => {
              const checked = value.includes(option.value)
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-hover",
                    option.disabled && "cursor-not-allowed opacity-50"
                  )}
                >
                  <Checkbox
                    checked={checked}
                    disabled={option.disabled}
                    onCheckedChange={() => toggle(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              )
            })}
          </div>
          {value.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1 border-t border-border pt-2">
              {value.map((v) => {
                const opt = options.find((o) => o.value === v)
                return (
                  <Badge key={v} variant="secondary" size="sm">
                    {opt?.label ?? v}
                    <button
                      type="button"
                      className="ml-1 rounded-full outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => toggle(v)}
                      aria-label={`Remove ${opt?.label ?? v}`}
                    >
                      ×
                    </button>
                  </Badge>
                )
              })}
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}

export { MultiSelect }
