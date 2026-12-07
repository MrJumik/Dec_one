import type { LucideIcon } from "lucide-react";

export type SearchCategoryId =
  | "candidates"
  | "applications"
  | "positions"
  | "tasks"
  | "users"
  | "departments";

export interface SearchResultItem {
  id: string;
  entityId: string;
  category: SearchCategoryId;
  title: string;
  subtitle: string;
  keywords?: string[];
}

export interface SearchCategoryConfig {
  id: SearchCategoryId;
  labelKey: string;
  icon: LucideIcon;
  badgeVariant: "default" | "secondary" | "info" | "warning" | "purple";
  iconClassName: string;
}

export interface GroupedSearchResults {
  category: SearchCategoryConfig;
  items: SearchResultItem[];
}
