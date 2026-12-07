"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { calendarKeys } from "@/features/calendar/constants/query-keys";
import {
  cancelCalendarMeeting,
  checkCalendarAvailability,
  createCalendarMeeting,
  disconnectCalendarGoogleConnection,
  fetchCalendarConnections,
  fetchCalendarMeetings,
  fetchCalendarUsers,
  updateCalendarMeeting,
  type AvailabilityCheckRequest,
  type AvailabilityCheckResponse,
} from "@/features/calendar/services/calendar-api.service";
import type { CalendarQuery } from "@/features/calendar/types/calendar.types";
import type {
  CreateMeetingRequest,
  UpdateMeetingRequest,
} from "@/features/calendar/utils/meeting-validation";

export function useCalendarMeetings(filter: CalendarQuery, enabled = true) {
  const query = useQuery({
    queryKey: calendarKeys.list(filter),
    queryFn: () => fetchCalendarMeetings(filter),
    enabled,
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
  };
}

export function useCalendarUsers() {
  const query = useQuery({
    queryKey: calendarKeys.users(),
    queryFn: fetchCalendarUsers,
    staleTime: 5 * 60_000,
  });

  return { users: query.data ?? [], isLoading: query.isLoading };
}

function useInvalidateCalendar() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: calendarKeys.meetings() });
}

export function useCreateMeetingMutation() {
  const invalidate = useInvalidateCalendar();
  return useMutation({
    mutationFn: (payload: CreateMeetingRequest) => createCalendarMeeting(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateMeetingMutation() {
  const invalidate = useInvalidateCalendar();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMeetingRequest }) =>
      updateCalendarMeeting(id, payload),
    onSuccess: invalidate,
  });
}

export function useCancelMeetingMutation() {
  const invalidate = useInvalidateCalendar();
  return useMutation({
    mutationFn: (id: string) => cancelCalendarMeeting(id),
    onSuccess: invalidate,
  });
}

export function useCalendarConnections() {
  const query = useQuery({
    queryKey: calendarKeys.connections(),
    queryFn: fetchCalendarConnections,
    staleTime: 30_000,
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    error: query.error,
  };
}

export function useDisconnectCalendarConnectionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => disconnectCalendarGoogleConnection(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: calendarKeys.connections() }),
  });
}

export function useAvailabilityCheckMutation() {
  return useMutation({
    mutationFn: (payload: AvailabilityCheckRequest): Promise<AvailabilityCheckResponse> =>
      checkCalendarAvailability(payload),
  });
}
