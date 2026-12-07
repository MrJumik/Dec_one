"use client"

import * as React from "react"

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

interface DataTableProps extends React.ComponentProps<"div"> {
  isLoading?: boolean
  skeletonRows?: number
  empty?: {
    icon: LucideIcon
    title: string
    description?: string
    action?: React.ReactNode
  }
}

function DataTable({
  children,
  isLoading = false,
  skeletonRows = 5,
  empty,
  className,
  ...props
}: DataTableProps) {
  if (isLoading) {
    return (
      <div className={cn("space-y-3", className)} {...props}>
        <Skeleton className="h-10 w-full rounded-lg" />
        {Array.from({ length: skeletonRows }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (empty) {
    return (
      <div className={cn("rounded-2xl border border-border", className)} {...props}>
        <EmptyState
          icon={empty.icon}
          title={empty.title}
          description={empty.description}
          action={empty.action}
        />
      </div>
    )
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-card",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

function DataTableHeader({ className, ...props }: React.ComponentProps<typeof TableHeader>) {
  return (
    <TableHeader
      className={cn("bg-muted/30 [&_tr]:border-border", className)}
      {...props}
    />
  )
}

function DataTableHead({ className, ...props }: React.ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      className={cn(
        "h-10 px-4 text-xs font-medium uppercase tracking-wide text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function DataTableRow({ className, ...props }: React.ComponentProps<typeof TableRow>) {
  return (
    <TableRow
      className={cn(
        "border-border transition-colors duration-150 hover:bg-hover data-[state=selected]:bg-hover",
        className
      )}
      {...props}
    />
  )
}

function DataTableCell({ className, ...props }: React.ComponentProps<typeof TableCell>) {
  return <TableCell className={cn("px-4 py-3", className)} {...props} />
}

export {
  DataTable,
  DataTableHeader,
  DataTableHead,
  DataTableRow,
  DataTableCell,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
}
