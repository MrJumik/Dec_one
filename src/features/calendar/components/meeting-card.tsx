"use client";

import { ExternalLinkIcon, UsersIcon, VideoIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { MEETING_STATUSES, MEETING_TYPES } from "@/features/calendar/constants/meeting-config";
import type {
  Meeting,
  MeetingParticipant,
} from "@/features/calendar/types/calendar.types";
import { formatMeetingTime } from "@/features/calendar/utils/calendar-grid";
import { ROUTES } from "@/lib/constants/routes";

interface MeetingCardProps {
  meeting: Meeting;
  participants: readonly MeetingParticipant[];
  compact?: boolean;
}

export function MeetingCard({ meeting, participants, compact = false }: MeetingCardProps) {
  const tTypes = useTranslations("calendar.meetingTypes");
  const tStatuses = useTranslations("calendar.meetingStatuses");
  const tDetails = useTranslations("calendar.details");
  const tAvailability = useTranslations("calendar.availability");
  const typeStyle = MEETING_TYPES[meeting.meetingType];
  const statusStyle = MEETING_STATUSES[meeting.status];
  const hasUnverified = participants.some(
    (participant) => participant.availabilityStatus === "unverified"
  );

  return (
    <div
      className="rounded-lg border border-border bg-card px-2.5 py-2 shadow-sm"
      style={{ borderLeft: `3px solid ${typeStyle.color}` }}
      data-status={meeting.status}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          {formatMeetingTime(meeting.startsAt)}
        </span>
        <Badge
          variant="outline"
          className="shrink-0 border-transparent px-1.5 py-0 text-[10px]"
          style={{ color: statusStyle.color }}
        >
          {tStatuses(meeting.status)}
        </Badge>
      </div>

      <p className={`truncate font-medium text-foreground ${compact ? "text-[11px]" : "text-xs"}`}>
        {tTypes(meeting.meetingType)}
      </p>

      {!compact && (
        <div className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
          {meeting.vacancyTitle ? <p className="truncate">{meeting.vacancyTitle}</p> : null}
          {participants.length > 0 ? (
            <p className="flex items-center gap-1">
              <UsersIcon className="size-3" aria-hidden />
              {participants.length}
            </p>
          ) : null}
          {hasUnverified ? (
            <p className="truncate text-warning">{tAvailability("unverified")}</p>
          ) : null}
          {meeting.googleMeetUrl ? (
            <a
              href={meeting.googleMeetUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-primary hover:underline"
            >
              <VideoIcon className="size-3" aria-hidden />
              {tDetails("googleMeet")}
              <ExternalLinkIcon className="size-3" aria-hidden />
            </a>
          ) : null}
        </div>
      )}

      {meeting.candidateId ? (
        <Link
          href={ROUTES.CANDIDATE(meeting.candidateId)}
          className="mt-1 block truncate text-[11px] text-primary hover:underline"
        >
          {tDetails("openCandidate")}
        </Link>
      ) : null}
    </div>
  );
}
