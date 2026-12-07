"use client"

import { SearchIcon, XIcon } from "lucide-react"

import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface SearchBarProps {
  value?: string
  onChange?: (value: string) => void
  onClear?: () => void
  placeholder?: string
  filters?: React.ReactNode
  actions?: React.ReactNode
  className?: string
  inputClassName?: string
}

function SearchBar({
  value,
  onChange,
  onClear,
  placeholder = "Search...",
  filters,
  actions,
  className,
  inputClassName,
}: SearchBarProps) {
  const hasValue = Boolean(value && value.length > 0)

  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="relative flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          className={cn("h-10 pl-9 pr-9", inputClassName)}
          aria-label={placeholder}
        />
        {hasValue && onClear && (
          <IconButton
            variant="ghost"
            size="sm"
            aria-label="Clear search"
            className="absolute top-1/2 right-1 -translate-y-1/2"
            onClick={onClear}
          >
            <XIcon className="size-4" />
          </IconButton>
        )}
      </div>
      {(filters || actions) && (
        <div className="flex flex-wrap items-center gap-2">
          {filters}
          {actions}
        </div>
      )}
    </div>
  )
}

export { SearchBar }
