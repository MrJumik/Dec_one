import { NextResponse, type NextRequest } from "next/server";

import { analyticsActorFromPrincipal } from "@/features/analytics/utils/analytics-actor";
import { isIsoDateValue } from "@/features/analytics/utils/analytics-date";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import {
  ANALYTICS_REJECTION_REASONS,
  ANALYTICS_SENIORITIES,
  ANALYTICS_SOURCES,
} from "@/features/analytics/constants/analytics-catalogs";
import type { CandidateExtensionPatch } from "@/features/candidates/types/candidate-extension.types";
import type { CandidateDocumentType } from "@/features/candidates/types/candidate.types";
import {
  candidateAccessDenied,
  createCandidateAccessChecker,
} from "@/lib/access-control/candidate-access";
import { getCandidate, patchExtension } from "@/lib/local-db/candidate-db";
import { apiError } from "@/lib/local-db/api-helpers";
import { isCandidateFileStoredName } from "@/lib/local-db/candidate-file-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** Only extension fields the candidate UI legitimately persists. */
const MUTABLE_EXTENSION_KEYS: ReadonlySet<string> = new Set([
  "documents",
  "timeline",
  "activityTimeline",
  "automation",
  "fieldValues",
  "initials",
  "duplicateOfCandidateId",
  "age",
  "district",
  "availableFrom",
  "experience",
  "riskReason",
  "riskReasons",
  "avatarColor",
  "referralId",
  "referralDepartment",
  "referralNotes",
  "seniority",
  "source",
  "sourceId",
  "sourceLabel",
  "vacancyId",
  "departmentId",
  "rejectionReasonId",
  "rejectionReasonLabel",
  "firstContactAt",
  "offerSentAt",
  "offerAcceptedAt",
  "hiredAt",
]);

const SENIORITY_VALUES: ReadonlySet<string> = new Set(
  ANALYTICS_SENIORITIES.map((entry) => entry.id)
);
const SOURCE_VALUES: ReadonlySet<string> = new Set(ANALYTICS_SOURCES.map((entry) => entry.id));
const REJECTION_REASON_VALUES: ReadonlySet<string> = new Set(
  ANALYTICS_REJECTION_REASONS.map((entry) => entry.id)
);

const DOCUMENT_TYPES: ReadonlySet<string> = new Set<CandidateDocumentType>([
  "cv",
  "passport",
  "tax_number",
  "reserve_plus",
  "military_id",
  "certificate",
  "other",
]);
const VERIFICATION_STATUSES: ReadonlySet<string> = new Set(["pending", "verified"]);
const WORKFLOW_STATUSES: ReadonlySet<string> = new Set(["pending", "created", "approved"]);
const ACTIVITY_TYPES: ReadonlySet<string> = new Set([
  "candidate_created",
  "recruiter_assigned",
  "interview_scheduled",
  "interview_completed",
  "security_check_requested",
  "security_check_approved",
  "onboarding_created",
  "documents_uploaded",
  "document_uploaded",
  "document_deleted",
  "document_replaced",
  "offer_sent",
  "candidate_hired",
  "pipeline_moved",
  "status_updated",
  "referral_updated",
  "task_created",
  "task_completed",
]);
const ACTIVITY_TONES: ReadonlySet<string> = new Set(["success", "warning", "info", "neutral"]);
const DANGEROUS_FIELD_KEYS: ReadonlySet<string> = new Set([
  "role",
  "roles",
  "permission",
  "permissions",
  "allowPermissions",
  "denyPermissions",
  "effectivePermissions",
  "dataScopes",
  "customScopes",
  "allowedBaseIds",
  "isAuthenticated",
  "authenticated",
  "admin",
  "superAdmin",
  "system",
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(record: Record<string, unknown>, allowed: ReadonlySet<string>): boolean {
  return Object.keys(record).every((key) => allowed.has(key));
}

function isBoundedString(value: unknown, maxLength = 1000): boolean {
  return typeof value === "string" && value.length <= maxLength;
}

function isOptionalString(value: unknown, maxLength = 1000): boolean {
  return value === undefined || isBoundedString(value, maxLength);
}

function isDocument(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  const allowedKeys = new Set([
    "id",
    "type",
    "label",
    "fileName",
    "mimeType",
    "fileDataUrl",
    "filePath",
    "uploadedAt",
    "uploadedBy",
    "notes",
    "verificationStatus",
  ]);

  if (!hasOnlyKeys(value, allowedKeys)) return false;
  if (
    !isBoundedString(value.id, 128) ||
    typeof value.type !== "string" ||
    !DOCUMENT_TYPES.has(value.type) ||
    !isBoundedString(value.label, 200) ||
    !isBoundedString(value.fileName, 500) ||
    !isBoundedString(value.mimeType, 200) ||
    !isBoundedString(value.uploadedAt, 64) ||
    !isBoundedString(value.uploadedBy, 200)
  ) {
    return false;
  }
  if (!isOptionalString(value.notes, 2000)) return false;
  if (value.verificationStatus !== undefined && !VERIFICATION_STATUSES.has(value.verificationStatus as string)) {
    return false;
  }

  if (typeof value.filePath === "string") {
    const storedName = value.filePath.split("/").pop();
    if (!isCandidateFileStoredName(storedName)) return false;
  } else if (value.filePath !== undefined) {
    return false;
  }

  if (typeof value.fileDataUrl === "string") {
    if (!/^(data:|blob:)/i.test(value.fileDataUrl)) return false;
  } else if (value.fileDataUrl !== undefined) {
    return false;
  }

  return true;
}

function isTimelineEvent(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  return (
    hasOnlyKeys(value, new Set(["id", "title", "description", "date"])) &&
    isBoundedString(value.id, 128) &&
    isBoundedString(value.title, 200) &&
    isBoundedString(value.description, 4000) &&
    isBoundedString(value.date, 64)
  );
}

function isActivityEvent(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  return (
    hasOnlyKeys(
      value,
      new Set(["id", "type", "title", "description", "date", "time", "user", "tone"])
    ) &&
    isBoundedString(value.id, 128) &&
    typeof value.type === "string" &&
    ACTIVITY_TYPES.has(value.type) &&
    isBoundedString(value.title, 200) &&
    isBoundedString(value.description, 4000) &&
    isBoundedString(value.date, 64) &&
    isBoundedString(value.time, 64) &&
    isBoundedString(value.user, 200) &&
    typeof value.tone === "string" &&
    ACTIVITY_TONES.has(value.tone)
  );
}

function isFieldValues(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  if (Object.keys(value).length > 200) return false;

  return Object.entries(value).every(([key, entry]) => {
    if (DANGEROUS_FIELD_KEYS.has(key) || key.length > 128) return false;
    if (typeof entry === "string") return entry.length <= 4000;
    if (typeof entry === "number" || typeof entry === "boolean" || entry === null) return true;
    return (
      Array.isArray(entry) &&
      entry.length <= 100 &&
      entry.every((item) => typeof item === "string" && item.length <= 500)
    );
  });
}

function isAutomation(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  if (
    !hasOnlyKeys(value, new Set(["securityCheck", "onboarding", "cleverStaff", "googleDrive"]))
  ) {
    return false;
  }

  const security = value.securityCheck;
  if (
    security !== undefined &&
    (!isPlainRecord(security) ||
      !hasOnlyKeys(
        security,
        new Set(["status", "jiraKey", "securityBoard", "description", "createdAt"])
      ) ||
      typeof security.status !== "string" ||
      !WORKFLOW_STATUSES.has(security.status) ||
      !isOptionalString(security.jiraKey, 128) ||
      !isOptionalString(security.securityBoard, 200) ||
      !isOptionalString(security.description, 2000) ||
      !isOptionalString(security.createdAt, 64))
  ) {
    return false;
  }

  const onboarding = value.onboarding;
  if (onboarding !== undefined) {
    if (
      !isPlainRecord(onboarding) ||
      !hasOnlyKeys(
        onboarding,
        new Set([
          "status",
          "jiraKey",
          "startDate",
          "recruiter",
          "checklist",
          "subtasks",
          "createdAt",
        ])
      ) ||
      typeof onboarding.status !== "string" ||
      !WORKFLOW_STATUSES.has(onboarding.status) ||
      !isOptionalString(onboarding.jiraKey, 128) ||
      !isOptionalString(onboarding.startDate, 64) ||
      !isOptionalString(onboarding.recruiter, 200) ||
      !isOptionalString(onboarding.createdAt, 64)
    ) {
      return false;
    }

    const checklist = onboarding.checklist;
    if (
      checklist !== undefined &&
      (!isPlainRecord(checklist) ||
        !hasOnlyKeys(
          checklist,
          new Set(["equipment", "corporateAccounts", "documents", "nda", "training"])
        ) ||
        Object.values(checklist).some((entry) => typeof entry !== "boolean"))
    ) {
      return false;
    }
    if (
      onboarding.subtasks !== undefined &&
      (!Array.isArray(onboarding.subtasks) ||
        onboarding.subtasks.length > 100 ||
        !onboarding.subtasks.every((entry) => typeof entry === "string" && entry.length <= 500))
    ) {
      return false;
    }
  }

  const cleverStaff = value.cleverStaff;
  if (
    cleverStaff !== undefined &&
    (!isPlainRecord(cleverStaff) ||
      !hasOnlyKeys(cleverStaff, new Set(["exported"])) ||
      typeof cleverStaff.exported !== "boolean")
  ) {
    return false;
  }

  const googleDrive = value.googleDrive;
  if (
    googleDrive !== undefined &&
    (!isPlainRecord(googleDrive) ||
      !hasOnlyKeys(googleDrive, new Set(["connected"])) ||
      typeof googleDrive.connected !== "boolean")
  ) {
    return false;
  }

  return true;
}

function isValidExtensionValue(key: string, value: unknown): boolean {
  switch (key) {
    case "documents":
      return Array.isArray(value) && value.length <= 100 && value.every(isDocument);
    case "timeline":
      return Array.isArray(value) && value.length <= 500 && value.every(isTimelineEvent);
    case "activityTimeline":
      return Array.isArray(value) && value.length <= 500 && value.every(isActivityEvent);
    case "automation":
      return isAutomation(value);
    case "fieldValues":
      return isFieldValues(value);
    case "riskReasons":
      return (
        Array.isArray(value) &&
        value.length <= 50 &&
        value.every((entry) => typeof entry === "string" && entry.length <= 500)
      );
    case "age":
      return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 120;
    case "initials":
    case "duplicateOfCandidateId":
    case "district":
    case "availableFrom":
    case "experience":
    case "riskReason":
    case "avatarColor":
    case "referralId":
    case "referralDepartment":
    case "referralNotes":
      return isOptionalString(value, 2000);
    case "seniority":
      return value === null || (typeof value === "string" && SENIORITY_VALUES.has(value));
    case "source":
      return value === undefined || (typeof value === "string" && SOURCE_VALUES.has(value));
    case "sourceId":
      return isOptionalString(value, 128);
    case "sourceLabel":
      return isOptionalString(value, 200);
    case "vacancyId":
      return isOptionalString(value, 128);
    case "departmentId":
      return isOptionalString(value, 128);
    case "rejectionReasonId":
      return isOptionalString(value, 128) || (typeof value === "string" && REJECTION_REASON_VALUES.has(value));
    case "rejectionReasonLabel":
      return isOptionalString(value, 200);
    case "firstContactAt":
    case "offerAcceptedAt":
      // Only lifecycle milestones are validated as dates here. `patchExtension`
      // compares previous/next state and records first_contact / offer_accepted
      // events through the normal candidate mutation path.
      return (
        value === null ||
        value === undefined ||
        (typeof value === "string" &&
          (value.trim().length === 0 || isIsoDateValue(value)))
      );
    case "offerSentAt":
    case "hiredAt":
      return isOptionalString(value, 64);
    default:
      return false;
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireApiPermission("edit_candidates");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const candidate = await getCandidate(id);
  if (!candidate) return apiError("not_found", "Candidate not found.", 404);

  const access = await createCandidateAccessChecker(auth.principal);
  if (!access.canAccess(candidate)) return candidateAccessDenied();

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  if (!isPlainRecord(raw)) {
    return apiError("invalid_patch", "Extension patch is invalid.", 400);
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!MUTABLE_EXTENSION_KEYS.has(key) || !isValidExtensionValue(key, value)) {
      return apiError("invalid_patch", `Extension field '${key}' is not allowed.`, 400);
    }
    sanitized[key] = value;
  }

  return NextResponse.json({
    data: await patchExtension(
      id,
      sanitized as CandidateExtensionPatch,
      analyticsActorFromPrincipal(auth.principal)
    ),
  });
}
