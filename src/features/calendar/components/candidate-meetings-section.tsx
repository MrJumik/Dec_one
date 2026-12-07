"use client";

import { useMemo, useState } from "react";
import { CalendarPlusIcon, ExternalLinkIcon, PencilIcon, VideoIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ConfirmationModal } from "@/components/shared/confirmation-modal";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { usePermission } from "@/features/auth/context/permission-context";
import { useSession } from "@/features/auth/context/session-context";
import {
  MEETING_STATUSES,
  MEETING_TYPES,
} from "@/features/calendar/constants/meeting-config";
import { MeetingFormDialog, type MeetingSubmit } from "@/features/calendar/components/meeting-form-dialog";
import {
  useAvailabilityCheckMutation,
  useCalendarMeetings,
  useCalendarUsers,
  useCancelMeetingMutation,
  useCreateMeetingMutation,
  useUpdateMeetingMutation,
} from "@/features/calendar/hooks/use-calendar";
import type {
  AvailabilityCheckResponse,
  CalendarUser,
} from "@/features/calendar/services/calendar-api.service";
import type { Meeting, MeetingParticipant } from "@/features/calendar/types/calendar.types";

interface CandidateMeetingsSectionProps {
  candidate: Candidate;
}

function meetingLabel(
  participant: MeetingParticipant,
  usersById: ReadonlyMap<string, CalendarUser>
): string {
  if (participant.participantKind === "internal" && participant.internalUserId) {
    return usersById.get(participant.internalUserId)?.fullName ?? participant.displayName;
  }
  return participant.displayName || participant.email;
}

export function CandidateMeetingsSection({ candidate }: CandidateMeetingsSectionProps) {
  const t = useTranslations("calendar.candidate");
  const tTypes = useTranslations("calendar.meetingTypes");
  const tStatuses = useTranslations("calendar.meetingStatuses");
  const tDetails = useTranslations("calendar.details");
  const tAvailability = useTranslations("calendar.availabilityPanel");
  const { session } = useSession();
  const canView = usePermission("view_calendar");
  const canCreate = usePermission("create_meetings");
  const canEdit = usePermission("edit_meetings");
  const canCancel = usePermission("cancel_meetings");
  const canViewTeam = usePermission("view_team_calendars");
  const currentUserId = session?.user.id;

  const { users } = useCalendarUsers();
  const usersById = useMemo(
    () => new Map(users.map((user) => [user.id, user])),
    [users]
  );

  const query = useMemo(() => {
    const from = new Date();
    from.setDate(from.getDate() - 365);
    const to = new Date();
    to.setDate(to.getDate() + 365);
    return { from: from.toISOString(), to: to.toISOString(), candidateId: candidate.id };
  }, [candidate.id]);

  const { data, isLoading, error } = useCalendarMeetings(query, canView);
  const createMutation = useCreateMeetingMutation();
  const updateMutation = useUpdateMeetingMutation();
  const cancelMutation = useCancelMeetingMutation();
  const availabilityMutation = useAvailabilityCheckMutation();

  const [availability, setAvailability] = useState<Record<string, AvailabilityCheckResponse>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [meetingToCancel, setMeetingToCancel] = useState<Meeting | null>(null);

  const meetings = useMemo(() => data?.meetings ?? [], [data]);
  const upcoming = useMemo(
    () =>
      meetings
        .filter((meeting) => meeting.status !== "cancelled" && Date.parse(meeting.endsAt) >= Date.now())
        .sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt)),
    [meetings]
  );
  const history = useMemo(
    () =>
      meetings
        .filter((meeting) => meeting.status === "cancelled" || Date.parse(meeting.endsAt) < Date.now())
        .sort((left, right) => Date.parse(right.startsAt) - Date.parse(left.startsAt)),
    [meetings]
  );

  if (!canView) return null;

  const canManage = (meeting: Meeting): boolean => {
    if (!canViewTeam && meeting.organizerUserId !== currentUserId) {
      const participants = data?.participantsByMeeting[meeting.id] ?? [];
      if (!participants.some((participant) => participant.internalUserId === currentUserId)) {
        return false;
      }
    }
    return true;
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (meeting: Meeting) => {
    setEditing(meeting);
    setDialogOpen(true);
  };

  const handleSubmit = async (submit: MeetingSubmit) => {
    try {
      if (submit.kind === "create") {
        await createMutation.mutateAsync({ ...submit.payload, candidateId: candidate.id });
      } else {
        await updateMutation.mutateAsync({ id: submit.id, payload: submit.payload });
      }
      toast.success(t("saved"));
      setDialogOpen(false);
      setEditing(null);
    } catch {
      toast.error(t("saveFailed"));
    }
  };

  const handleAvailability = async (meeting: Meeting) => {
    const startsAt = Date.parse(meeting.startsAt);
    if (!Number.isFinite(startsAt)) return;
    try {
      const result = await availabilityMutation.mutateAsync({
        meetingId: meeting.id,
        from: new Date(startsAt - 12 * 60 * 60_000).toISOString(),
        to: new Date(startsAt + 12 * 60 * 60_000).toISOString(),
        durationMinutes: meeting.durationMinutes,
      });
      setAvailability((previous) => ({ ...previous, [meeting.id]: result }));
      toast.success(tAvailability("checked"));
    } catch {
      toast.error(tAvailability("failed"));
    }
  };

  const handleCancel = async () => {
    if (!meetingToCancel) return;
    try {
      await cancelMutation.mutateAsync(meetingToCancel.id);
      toast.success(t("cancelled"));
      setMeetingToCancel(null);
    } catch {
      toast.error(t("cancelFailed"));
    }
  };

  const renderMeeting = (meeting: Meeting) => {
    const participants = data?.participantsByMeeting[meeting.id] ?? [];
    const typeStyle = MEETING_TYPES[meeting.meetingType];
    const statusStyle = MEETING_STATUSES[meeting.status];
    const hasUnverified = participants.some(
      (participant) => participant.availabilityStatus === "unverified"
    );

    return (
      <div
        key={meeting.id}
        className="rounded-xl border border-border bg-card p-3"
        style={{ borderLeft: `3px solid ${typeStyle.color}` }}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {new Date(meeting.startsAt).toLocaleString()}
              </span>
              <Badge variant="outline" className="border-transparent" style={{ color: typeStyle.color }}>
                {tTypes(meeting.meetingType)}
              </Badge>
              <Badge variant="outline" className="border-transparent" style={{ color: statusStyle.color }}>
                {tStatuses(meeting.status)}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {tDetails("minutes", { count: meeting.durationMinutes })}
              {" · "}
              {usersById.get(meeting.organizerUserId)?.fullName ?? t("unknownUser")}
              {hasUnverified ? ` · ${t("availabilityUnverified")}` : ""}
            </p>
            {meeting.description ? (
              <p className="whitespace-pre-wrap text-xs text-foreground">{meeting.description}</p>
            ) : null}
            {participants.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("participants")}: {participants.map((item) => meetingLabel(item, usersById)).join(", ")}
              </p>
            ) : null}
            {meeting.googleMeetUrl ? (
              <a
                href={meeting.googleMeetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <VideoIcon className="size-3" aria-hidden />
                {tDetails("googleMeet")}
                <ExternalLinkIcon className="size-3" aria-hidden />
              </a>
            ) : null}
            {meeting.status !== "cancelled" ? (
              <div className="pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => void handleAvailability(meeting)}
                  disabled={availabilityMutation.isPending}
                >
                  {availabilityMutation.isPending
                    ? tAvailability("checking")
                    : tAvailability("check")}
                </Button>
                {availability[meeting.id] ? (
                  <div className="mt-2 space-y-1 rounded-lg border border-border bg-muted/20 p-2 text-xs">
                    <p className="font-medium text-foreground">{tAvailability("title")}</p>
                    {availability[meeting.id].commonSlots.slots.length === 0 ? (
                      <p className="text-muted-foreground">{tAvailability("noSlots")}</p>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {availability[meeting.id].commonSlots.slots.map((slot) => (
                          <span
                            key={slot.start}
                            className="rounded-md border border-border bg-background px-1.5 py-0.5"
                          >
                            {new Date(slot.start).toLocaleString()}
                          </span>
                        ))}
                      </div>
                    )}
                    {availability[meeting.id].commonSlots.warnings.length > 0 ? (
                      <p className="text-muted-foreground">
                        {tAvailability("warningsTitle")}:{" "}
                        {availability[meeting.id].commonSlots.warnings
                          .map(
                            (warning) =>
                              participants.find((item) => item.id === warning.participantId)
                                ?.displayName ?? warning.participantId
                          )
                          .join(", ")}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {meeting.status !== "cancelled" && canManage(meeting) ? (
            <div className="flex flex-wrap gap-1.5">
              {canEdit ? (
                <Button variant="outline" size="sm" onClick={() => openEdit(meeting)}>
                  <PencilIcon className="size-3.5" aria-hidden />
                  {t("edit")}
                </Button>
              ) : null}
              {canCancel ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMeetingToCancel(meeting)}
                  className="text-destructive"
                >
                  <XIcon className="size-3.5" aria-hidden />
                  {t("cancel")}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <>
      <ProfileSection
        title={t("title")}
        description={t("description")}
        action={
          canCreate ? (
            <Button size="sm" onClick={openCreate}>
              <CalendarPlusIcon className="size-4" aria-hidden />
              {t("schedule")}
            </Button>
          ) : null
        }
      >
        {isLoading ? (
          <div className="flex justify-center p-6">
            <Spinner className="size-5" />
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">{t("loadFailed")}</p>
        ) : (
          <div className="space-y-5">
            <section className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("upcoming")}
              </h4>
              {upcoming.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                  {t("emptyUpcoming")}
                </p>
              ) : (
                <div className="space-y-2">{upcoming.map(renderMeeting)}</div>
              )}
            </section>

            <section className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("history")}
              </h4>
              {history.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                  {t("emptyHistory")}
                </p>
              ) : (
                <div className="space-y-2">{history.map(renderMeeting)}</div>
              )}
            </section>
          </div>
        )}
      </ProfileSection>

      <MeetingFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        candidate={{
          id: candidate.id,
          fullName: candidate.fullName,
          email: candidate.email,
          position: candidate.position,
          vacancyId: candidate.vacancyId,
        }}
        users={users}
        defaultUserId={currentUserId}
        meeting={editing}
        participants={editing ? data?.participantsByMeeting[editing.id] ?? [] : []}
        isSaving={createMutation.isPending || updateMutation.isPending}
        onSubmit={handleSubmit}
      />

      <ConfirmationModal
        open={Boolean(meetingToCancel)}
        onOpenChange={(open) => {
          if (!open) setMeetingToCancel(null);
        }}
        title={t("cancelTitle")}
        description={t("cancelDescription")}
        confirmLabel={t("confirmCancel")}
        variant="destructive"
        isLoading={cancelMutation.isPending}
        onConfirm={() => void handleCancel()}
      />
    </>
  );
}
