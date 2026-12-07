import type { ApplicationSource, ApplicationStatus } from "@/features/applications/types/application.types";

export interface ApplicationFiltersState {
  search: string;
  status: ApplicationStatus | "all";
  source: ApplicationSource | "all";
  owner: string;
}

export const DEFAULT_APPLICATION_FILTERS: ApplicationFiltersState = {
  search: "",
  status: "all",
  source: "all",
  owner: "all",
};
