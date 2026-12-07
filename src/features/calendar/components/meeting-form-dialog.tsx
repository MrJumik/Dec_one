"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { PlusIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { MEETING_DURATION_OPTIONS } from "@/features/calendar/constants/meeting-config";
import type { CalendarUser } from "@/features/calendar/services/calendar-api.service";
import type {
  Meeting,
  MeetingParticipant,
  MeetingType,
  ParticipantInput,
} from "@/features/calendar/types/calendar.types";
import type {
  CreateMeetingRequest,
  UpdateMeetingRequest,
} from "@/features/calendar/utils/meeting-validation";

const formSchema = z
  .object({
    meetingType: z.enum(["initial", "technical", "final", "other"]),
    date: z.string().min(1),
    startTime: z.string().min(1),
    durationMinutes: z.number().int().min(5).max(480),
    organizerUserId: z.string().min(1),
    internalUserIds: z.array(z.string()),
    externalEmails: z.array(z.string().email()),
    description: z.string().max(2000),
  })
  .superRefine((values, context) => {
    if (!Number.isFinite(Date.parse(`${values.date}T${values.startTime}:00`))) {
      context.addIssue({
        code: "custom",
        path: ["startTime"],
        message: "Invalid date or time.",
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

export type MeetingSubmit =
  | { kind: "create"; payload: CreateMeetingRequest }
  | { kind: "update"; id: string; payload: UpdateMeetingRequest };

interface MeetingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: {
    id: string;
    fullName: string;
    email: string;
    position: string;
    vacancyId?: string;
  };
  users: readonly CalendarUser[];
  defaultUserId?: string;
  meeting?: Meeting | null;
  participants?: readonly MeetingParticipant[];
  isSaving?: boolean;
  onSubmit: (submit: MeetingSubmit) => Promise<void>;
}

function defaultFormValues(input: {
  meeting?: Meeting | null;
  participants?: readonly MeetingParticipant[];
  defaultUserId?: string;
}): FormValues {
  const startsAt = input.meeting ? new Date(input.meeting.startsAt) : new Date();
  if (!input.meeting) startsAt.setMinutes(Math.ceil(startsAt.getMinutes() / 30) * 30, 0, 0);

  const internalUserIds =
    input.participants
      ?.filter((participant) => participant.participantKind === "internal")
      .map((participant) => participant.internalUserId)
      .filter((id): id is string => Boolean(id)) ?? [];
  const organizerUserId = input.meeting?.organizerUserId ?? input.defaultUserId ?? "";
  if (organizerUserId && !internalUserIds.includes(organizerUserId)) {
    internalUserIds.unshift(organizerUserId);
  }

  return {
    meetingType: input.meeting?.meetingType ?? "initial",
    date: format(startsAt, "yyyy-MM-dd"),
    startTime: format(startsAt, "HH:mm"),
    durationMinutes: input.meeting?.durationMinutes ?? 30,
    organizerUserId,
    internalUserIds: [...new Set(internalUserIds)],
    externalEmails:
      input.participants
        ?.filter((participant) => participant.participantKind === "external")
        .map((participant) => participant.email) ?? [],
    description: input.meeting?.description ?? "",
  };
}

export function MeetingFormDialog({
  open,
  onOpenChange,
  candidate,
  users,
  defaultUserId,
  meeting,
  participants,
  isSaving = false,
  onSubmit,
}: MeetingFormDialogProps) {
  const t = useTranslations("calendar.form");
  const tCandidate = useTranslations("calendar.candidate");
  const tTypes = useTranslations("calendar.meetingTypes");
  const [emailDraft, setEmailDraft] = useState("");

  const userById = useMemo(() => new Map(users.map((user) => [user.id, user])), [users]);
  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: defaultFormValues({ meeting, participants, defaultUserId }),
  });

  useEffect(() => {
    if (!open) return;
    setEmailDraft("");
    reset(defaultFormValues({ meeting, participants, defaultUserId }));
    // Users load asynchronously; resetting only on dialog/meeting change keeps
    // the organizer default stable while the user types.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, meeting?.id, reset]);

  const addInternalUser = (userId: string | null) => {
    if (!userId || userId === "none") return;
    const current = getValues("internalUserIds");
    if (!current.includes(userId)) setValue("internalUserIds", [...current, userId]);
  };

  const addExternalEmail = () => {
    const email = emailDraft.trim().toLowerCase();
    if (!z.string().email().safeParse(email).success) return;
    const current = getValues("externalEmails");
    if (!current.includes(email)) setValue("externalEmails", [...current, email]);
    setEmailDraft("");
  };

  const handleFormSubmit = async (values: FormValues) => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const startsAt = new Date(`${values.date}T${values.startTime}:00`).toISOString();

    const buildParticipants = (organizerUserId: string): ParticipantInput[] => {
      const items: ParticipantInput[] = [];
      const ids = [...new Set([organizerUserId, ...values.internalUserIds])];
      for (const id of ids) {
        const user = userById.get(id);
        if (!user) continue;
        items.push({
          participantKind: "internal",
          internalUserId: id,
          email: user.email,
          displayName: user.fullName,
          role: id === organizerUserId ? "organizer" : "interviewer",
        });
      }
      for (const email of values.externalEmails) {
        items.push({
          participantKind: "external",
          email,
          displayName: email.split("@")[0],
          role: "external",
        });
      }
      return items;
    };

    if (meeting) {
      const payload: UpdateMeetingRequest = {
        organizerUserId: values.organizerUserId,
        meetingType: values.meetingType as MeetingType,
        startsAt,
        durationMinutes: values.durationMinutes,
        timezone,
        description: values.description,
        participants: buildParticipants(values.organizerUserId),
      };
      await onSubmit({ kind: "update", id: meeting.id, payload });
      return;
    }

    const payload: CreateMeetingRequest = {
      candidateId: candidate.id,
      organizerUserId: values.organizerUserId,
      meetingType: values.meetingType as MeetingType,
      startsAt,
      durationMinutes: values.durationMinutes,
      timezone,
      description: values.description,
      participants: buildParticipants(values.organizerUserId),
    };
    await onSubmit({ kind: "create", payload });
  };

  const internalUserIds = useWatch({ control, name: "internalUserIds" }) ?? [];
  const externalEmails = useWatch({ control, name: "externalEmails" }) ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{meeting ? t("editTitle") : t("createTitle")}</DialogTitle>
          <DialogDescription>
            {candidate.fullName}
            {candidate.position ? ` · ${candidate.position}` : ""}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
          <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
            {tCandidate("autoBind")}
            <span className="mt-1 block text-foreground">
              {candidate.email || tCandidate("noCandidateEmail")}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("meetingType")}</Label>
              <Controller
                control={control}
                name="meetingType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(["initial", "technical", "final", "other"] as const).map((type) => (
                        <SelectItem key={type} value={type}>
                          {tTypes(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("organizer")}</Label>
              <Controller
                control={control}
                name="organizerUserId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.organizerUserId ? (
                <p className="text-xs text-destructive">{t("required")}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="meeting-date">{t("date")}</Label>
              <Input id="meeting-date" type="date" {...register("date")} />
              {errors.date ? <p className="text-xs text-destructive">{t("required")}</p> : null}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="meeting-time">{t("startTime")}</Label>
                <Input id="meeting-time" type="time" {...register("startTime")} />
                {errors.startTime ? (
                  <p className="text-xs text-destructive">{t("invalidTime")}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label>{t("duration")}</Label>
                <Controller
                  control={control}
                  name="durationMinutes"
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(value) => field.onChange(Number(value))}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MEETING_DURATION_OPTIONS.map((minutes) => (
                          <SelectItem key={minutes} value={String(minutes)}>
                            {t("minutes", { count: minutes })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("internalParticipants")}</Label>
            <Select value="none" onValueChange={addInternalUser}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("addInternal")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("addInternal")}</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex flex-wrap gap-1.5">
              {internalUserIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-1 text-xs"
                  onClick={() =>
                    setValue(
                      "internalUserIds",
                      getValues("internalUserIds").filter((item) => item !== id)
                    )
                  }
                >
                  {userById.get(id)?.fullName ?? id}
                  <XIcon className="size-3" aria-hidden />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="external-email">{t("externalParticipants")}</Label>
            <div className="flex gap-2">
              <Input
                id="external-email"
                type="email"
                value={emailDraft}
                onChange={(event) => setEmailDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addExternalEmail();
                  }
                }}
                placeholder={t("externalPlaceholder")}
              />
              <Button type="button" variant="outline" onClick={addExternalEmail}>
                <PlusIcon className="size-4" aria-hidden />
                {t("add")}
              </Button>
            </div>
            <ExternalEmailChips
              emails={externalEmails}
              onRemove={(email) =>
                setValue(
                  "externalEmails",
                  getValues("externalEmails").filter((item) => item !== email)
                )
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="meeting-description">{t("description")}</Label>
            <Textarea id="meeting-description" rows={3} {...register("description")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Spinner className="size-4" /> : null}
              {meeting ? t("save") : t("schedule")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExternalEmailChips({
  emails,
  onRemove,
}: {
  emails: string[];
  onRemove: (email: string) => void;
}) {
  if (emails.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {emails.map((email) => (
        <button
          key={email}
          type="button"
          className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-1 text-xs"
          onClick={() => onRemove(email)}
        >
          {email}
          <XIcon className="size-3" aria-hidden />
        </button>
      ))}
    </div>
  );
}
