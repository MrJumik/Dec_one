import {
  BriefcaseIcon,
  Building2Icon,
  FileTextIcon,
  ListTodoIcon,
  UserCogIcon,
  UsersIcon,
} from "lucide-react";

import type {
  SearchCategoryConfig,
  SearchCategoryId,
} from "@/features/global-search/types/search.types";

export const SEARCH_CATEGORY_CONFIG: Record<SearchCategoryId, SearchCategoryConfig> = {
  candidates: {
    id: "candidates",
    labelKey: "candidates",
    icon: UsersIcon,
    badgeVariant: "info",
    iconClassName: "bg-info/15 text-info",
  },
  applications: {
    id: "applications",
    labelKey: "applications",
    icon: FileTextIcon,
    badgeVariant: "info",
    iconClassName: "bg-info/15 text-info",
  },
  positions: {
    id: "positions",
    labelKey: "positions",
    icon: BriefcaseIcon,
    badgeVariant: "default",
    iconClassName: "bg-primary/15 text-primary",
  },
  tasks: {
    id: "tasks",
    labelKey: "tasks",
    icon: ListTodoIcon,
    badgeVariant: "warning",
    iconClassName: "bg-warning/15 text-warning",
  },
  users: {
    id: "users",
    labelKey: "users",
    icon: UserCogIcon,
    badgeVariant: "purple",
    iconClassName: "bg-[#a855f7]/15 text-[#a855f7]",
  },
  departments: {
    id: "departments",
    labelKey: "departments",
    icon: Building2Icon,
    badgeVariant: "secondary",
    iconClassName: "bg-secondary text-secondary-foreground",
  },
};

export const SEARCH_CATEGORY_ORDER: SearchCategoryId[] = [
  "candidates",
  "applications",
  "positions",
  "tasks",
  "users",
  "departments",
];
