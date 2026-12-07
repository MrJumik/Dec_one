"use client"

import {
  MapPinIcon,
  MoreHorizontalIcon,
  PhoneIcon,
  StarIcon,
  ClockIcon,
} from "lucide-react"

import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { IconButton } from "@/components/ui/icon-button"
import { CandidateAvatar } from "@/components/shared/candidate-avatar"
import { StatusBadge, type PipelineStage } from "@/components/shared/status-badge"
import { cn } from "@/lib/utils"

interface CandidateCardProps {
  name: string
  initials?: string
  avatarDataUrl?: string
  avatarUrl?: string
  avatarColor?: string
  status: PipelineStage
  phone?: string
  age?: string
  location?: string
  experience?: string
  source?: string
  isStarred?: boolean
  accentColor?: string
  onStarClick?: () => void
  onMenuClick?: () => void
  onClick?: () => void
  footer?: React.ReactNode
  children?: React.ReactNode
  className?: string
}

function CandidateCard({
  name,
  initials,
  avatarDataUrl,
  avatarUrl,
  avatarColor = "bg-primary",
  status,
  phone,
  age,
  location,
  experience,
  source,
  isStarred = false,
  accentColor,
  onStarClick,
  onMenuClick,
  onClick,
  footer,
  children,
  className,
}: CandidateCardProps) {
  const displayInitials =
    initials ?? name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()

  return (
    <Card
      interactive={!!onClick}
      onClick={onClick}
      className={cn("overflow-hidden", className)}
    >
      {accentColor && (
        <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />
      )}
      <CardContent className="space-y-4 p-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <CandidateAvatar
              initials={displayInitials}
              avatarDataUrl={avatarDataUrl}
              avatarUrl={avatarUrl}
              avatarColor={avatarColor}
              className="size-11 rounded-xl"
              fallbackClassName="rounded-xl text-sm font-semibold text-white"
              alt={name}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-base font-semibold">{name}</h3>
                {onStarClick && (
                  <IconButton
                    variant="ghost"
                    size="sm"
                    aria-label={isStarred ? "Remove from favorites" : "Add to favorites"}
                    className={cn(isStarred && "text-primary")}
                    onClick={(e) => {
                      e.stopPropagation()
                      onStarClick()
                    }}
                  >
                    <StarIcon className={cn("size-4", isStarred && "fill-current")} />
                  </IconButton>
                )}
              </div>
              {(age || location || experience) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {age && <span>{age}</span>}
                  {location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPinIcon className="size-3" />
                      {location}
                    </span>
                  )}
                  {experience && (
                    <span className="inline-flex items-center gap-1">
                      <ClockIcon className="size-3" />
                      {experience}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          {onMenuClick && (
            <IconButton
              variant="ghost"
              size="sm"
              aria-label="More options"
              onClick={(e) => {
                e.stopPropagation()
                onMenuClick()
              }}
            >
              <MoreHorizontalIcon className="size-4" />
            </IconButton>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <StatusBadge status={status} size="sm" />
            {source && (
              <span className="text-xs text-muted-foreground">from {source}</span>
            )}
          </div>
          {phone && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <PhoneIcon className="size-3" />
              {phone}
            </span>
          )}
        </div>

        {children}
      </CardContent>

      {footer && <CardFooter className="gap-2 pt-0">{footer}</CardFooter>}
    </Card>
  )
}

export { CandidateCard }
