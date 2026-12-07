import type { ReferralStatus } from "@/features/referrals/types/referral.types";

export const REFERRAL_STATUS_OPTIONS: ReferralStatus[] = [
  "new",
  "contacted",
  "waiting",
  "converted",
  "duplicate",
  "rejected",
];

export const ACTIVE_REFERRAL_STATUSES: ReferralStatus[] = [
  "new",
  "contacted",
  "waiting",
  "duplicate",
];

export const REFERRAL_BADGE_STYLES = {
  duplicate: "border-destructive/30 bg-destructive/10 text-destructive",
  converted: "border-success/30 bg-success/10 text-success",
  archived: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
  new: "border-info/30 bg-info/10 text-info",
  rejected: "border-warning/30 bg-warning/10 text-warning",
} as const;

export const REFERRAL_STATUS_STYLES: Record<
  ReferralStatus,
  { badge: string; label: string }
> = {
  new: {
    badge: "border-info/30 bg-info/10 text-info",
    label: "New",
  },
  contacted: {
    badge: "border-primary/30 bg-primary/10 text-primary",
    label: "Contacted",
  },
  waiting: {
    badge: "border-warning/30 bg-warning/10 text-warning",
    label: "Waiting",
  },
  converted: {
    badge: "border-success/30 bg-success/10 text-success",
    label: "Converted",
  },
  duplicate: {
    badge: "border-destructive/30 bg-destructive/10 text-destructive",
    label: "Duplicate",
  },
  rejected: {
    badge: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
    label: "Rejected",
  },
};
