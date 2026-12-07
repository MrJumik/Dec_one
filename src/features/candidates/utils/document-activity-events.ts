import { format } from "date-fns";

import { ACTIVITY_TIMELINE_EVENT_CONFIG } from "@/features/candidates/constants/activity-timeline-config";
import type {
  ActivityTimelineEvent,
  ActivityTimelineEventType,
} from "@/features/candidates/types/activity-timeline.types";
import type { Candidate, CandidateDocument } from "@/features/candidates/types/candidate.types";

function formatActivityTime(date = new Date()): string {
  return format(date, "hh:mm a");
}

function formatActivityDate(date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

function createDocumentActivityEvent(
  type: ActivityTimelineEventType,
  title: string,
  description: string,
  user: string
): ActivityTimelineEvent {
  return {
    id: `activity-doc-${type}-${Date.now()}`,
    type,
    title,
    description,
    date: formatActivityDate(),
    time: formatActivityTime(),
    user,
    tone: ACTIVITY_TIMELINE_EVENT_CONFIG[type].tone,
  };
}

export function buildDocumentUploadedTimelineEvent(
  candidate: Candidate,
  document: CandidateDocument,
  actorName: string
): ActivityTimelineEvent {
  return createDocumentActivityEvent(
    "document_uploaded",
    "Document Uploaded",
    `${document.label} (${document.fileName}) uploaded for ${candidate.fullName}.`,
    actorName
  );
}

export function buildDocumentReplacedTimelineEvent(
  candidate: Candidate,
  document: CandidateDocument,
  actorName: string
): ActivityTimelineEvent {
  return createDocumentActivityEvent(
    "document_replaced",
    "Document Replaced",
    `${document.label} replaced with ${document.fileName} for ${candidate.fullName}.`,
    actorName
  );
}

export function buildDocumentDeletedTimelineEvent(
  candidate: Candidate,
  document: CandidateDocument,
  actorName: string
): ActivityTimelineEvent {
  return createDocumentActivityEvent(
    "document_deleted",
    "Document Deleted",
    `${document.label} (${document.fileName}) removed from ${candidate.fullName}.`,
    actorName
  );
}

export function buildDocumentsUploadedLegacyEvent(
  candidate: Candidate,
  actorName: string
): ActivityTimelineEvent {
  return createDocumentActivityEvent(
    "documents_uploaded",
    "Documents Updated",
    `Document library updated for ${candidate.fullName}.`,
    actorName
  );
}
