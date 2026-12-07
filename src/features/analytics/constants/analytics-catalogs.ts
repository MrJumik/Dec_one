export const ANALYTICS_SENIORITIES = [
  { id: "junior", labelKey: "analytics.seniority.junior", sortOrder: 10 },
  { id: "middle", labelKey: "analytics.seniority.middle", sortOrder: 20 },
  { id: "senior", labelKey: "analytics.seniority.senior", sortOrder: 30 },
] as const;

/** `sourceId` is the stable key; the legacy `source` string remains supported. */
export const ANALYTICS_SOURCES = [
  { id: "work_ua", labelKey: "analytics.sources.workUa", sortOrder: 10 },
  { id: "linkedin", labelKey: "analytics.sources.linkedin", sortOrder: 20 },
  { id: "djinni", labelKey: "analytics.sources.djinni", sortOrder: 30 },
  { id: "referral", labelKey: "analytics.sources.referral", sortOrder: 40 },
  { id: "telegram", labelKey: "analytics.sources.telegram", sortOrder: 50 },
  { id: "website", labelKey: "analytics.sources.website", sortOrder: 60 },
  { id: "other", labelKey: "analytics.sources.other", sortOrder: 70 },
] as const;

export const ANALYTICS_REJECTION_REASONS = [
  {
    id: "not_suitable",
    labelKey: "analytics.rejectionReasons.notSuitable",
    sortOrder: 10,
  },
  {
    id: "declined",
    labelKey: "analytics.rejectionReasons.declined",
    sortOrder: 20,
  },
  {
    id: "no_response",
    labelKey: "analytics.rejectionReasons.noResponse",
    sortOrder: 30,
  },
  {
    id: "security_failed",
    labelKey: "analytics.rejectionReasons.securityFailed",
    sortOrder: 40,
  },
  {
    id: "counter_offer",
    labelKey: "analytics.rejectionReasons.counterOffer",
    sortOrder: 50,
  },
] as const;

/** Initial reporting units. `dec` and `prod` remain organization groups. */
export const ANALYTICS_DEPARTMENTS = [
  { id: "bu", labelKey: "analytics.departments.bu", sortOrder: 10 },
  { id: "rnd", labelKey: "analytics.departments.rnd", sortOrder: 20 },
  { id: "eng", labelKey: "analytics.departments.eng", sortOrder: 30 },
  { id: "mass", labelKey: "analytics.departments.mass", sortOrder: 40 },
] as const;

/** Defaults stay permissive to avoid changing existing rejection flows. */
export const DEFAULT_ANALYTICS_PROCESS_RULES = {
  requireRejectionReason: false,
} as const;
