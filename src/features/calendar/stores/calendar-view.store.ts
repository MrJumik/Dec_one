"use client";

import { create } from "zustand";

import type { CalendarView } from "@/features/calendar/constants/meeting-config";
import type { MeetingStatus, MeetingType } from "@/features/calendar/types/calendar.types";

export interface CalendarFilters {
  recruiterId: string;
  employeeId: string;
  meetingType: MeetingType | "";
  status: MeetingStatus | "";
}

export const EMPTY_CALENDAR_FILTERS: CalendarFilters = {
  recruiterId: "",
  employeeId: "",
  meetingType: "",
  status: "",
};

interface CalendarViewStore {
  /** Session-only UI state: no meetings, tokens, or filters in localStorage. */
  view: CalendarView;
  date: string;
  filters: CalendarFilters;
  setView: (view: CalendarView) => void;
  setDate: (date: string) => void;
  setFilters: (patch: Partial<CalendarFilters>) => void;
  resetFilters: () => void;
}

export const useCalendarViewStore = create<CalendarViewStore>()((set) => ({
  view: "week",
  date: "",
  filters: EMPTY_CALENDAR_FILTERS,

  setView: (view) => set({ view }),
  setDate: (date) => set({ date }),
  setFilters: (patch) => set((state) => ({ filters: { ...state.filters, ...patch } })),
  resetFilters: () => set({ filters: EMPTY_CALENDAR_FILTERS }),
}));
