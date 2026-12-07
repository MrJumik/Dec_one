import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import {
  candidateHref,
  emitActivityFeedEvent,
} from "@/features/workflow/services/workflow-side-effects";
import type {
  CandidateDocument,
  ReplaceCandidateDocumentInput,
  UploadCandidateDocumentInput,
} from "@/features/candidates/types/candidate.types";
import {
  createDocumentId,
  readFileAsDataUrl,
} from "@/features/candidates/utils/candidate-document-utils";
import {
  buildDocumentDeletedTimelineEvent,
  buildDocumentReplacedTimelineEvent,
  buildDocumentUploadedTimelineEvent,
} from "@/features/candidates/utils/document-activity-events";
import { prependActivityTimelineEvent } from "@/features/candidates/utils/activity-timeline-events";
import { prependTimelineEvent } from "@/features/candidates/utils/automation-helpers";
import type { Candidate } from "@/features/candidates/types/candidate.types";

interface DocumentMutationContext {
  candidate: Candidate;
  actor: WorkflowActor;
  documentLabel: string;
}

function buildDocumentRecord(
  input: UploadCandidateDocumentInput,
  label: string,
  fileDataUrl: string
): CandidateDocument {
  const today = new Date().toISOString().slice(0, 10);

  return {
    id: createDocumentId(),
    type: input.type,
    label,
    fileName: input.file.name,
    mimeType: input.file.type || "application/octet-stream",
    fileDataUrl,
    uploadedAt: today,
    uploadedBy: input.uploadedBy,
    notes: input.notes?.trim() || undefined,
    verificationStatus: input.verificationStatus ?? "verified",
  };
}

function emitDocumentFeedEvent(
  type: "candidate_document_uploaded" | "candidate_document_deleted" | "candidate_document_replaced",
  context: DocumentMutationContext,
  action: string
): void {
  emitActivityFeedEvent({
    type,
    actor: context.actor,
    action,
    target: context.candidate.fullName,
    targetHref: candidateHref(context.candidate.id),
  });
}

export async function prepareUploadDocument(
  input: UploadCandidateDocumentInput,
  label: string
): Promise<CandidateDocument> {
  const fileDataUrl = await readFileAsDataUrl(input.file);
  return buildDocumentRecord(input, label, fileDataUrl);
}

export async function prepareReplaceDocument(
  existing: CandidateDocument,
  input: ReplaceCandidateDocumentInput
): Promise<CandidateDocument> {
  const fileDataUrl = await readFileAsDataUrl(input.file);
  const today = new Date().toISOString().slice(0, 10);

  return {
    ...existing,
    fileName: input.file.name,
    mimeType: input.file.type || existing.mimeType,
    fileDataUrl,
    uploadedAt: today,
    uploadedBy: input.uploadedBy,
    notes: input.notes?.trim() || existing.notes,
    verificationStatus: existing.type === "military_id" ? "pending" : "verified",
  };
}

export function applyDocumentUpload(
  candidate: Candidate,
  document: CandidateDocument,
  actor: WorkflowActor
): Candidate {
  const withoutSameType = candidate.documents.filter((entry) => entry.type !== document.type);
  const activityEvent = buildDocumentUploadedTimelineEvent(candidate, document, actor.userName);
  const timelineEvent = {
    id: `tl-doc-${Date.now()}`,
    title: "Document Uploaded",
    description: `${document.label} added to candidate profile`,
    date: document.uploadedAt,
  };

  emitDocumentFeedEvent(
    "candidate_document_uploaded",
    { candidate, actor, documentLabel: document.label },
    `uploaded ${document.label}`
  );

  return {
    ...candidate,
    documents: [document, ...withoutSameType],
    timeline: prependTimelineEvent(candidate.timeline, timelineEvent),
    activityTimeline: prependActivityTimelineEvent(
      candidate.activityTimeline ?? [],
      activityEvent
    ),
  };
}

export function applyDocumentReplace(
  candidate: Candidate,
  document: CandidateDocument,
  actor: WorkflowActor
): Candidate {
  const activityEvent = buildDocumentReplacedTimelineEvent(candidate, document, actor.userName);
  const timelineEvent = {
    id: `tl-doc-${Date.now()}`,
    title: "Document Replaced",
    description: `${document.label} file updated`,
    date: document.uploadedAt,
  };

  emitDocumentFeedEvent(
    "candidate_document_replaced",
    { candidate, actor, documentLabel: document.label },
    `replaced ${document.label}`
  );

  return {
    ...candidate,
    documents: candidate.documents.map((entry) =>
      entry.id === document.id ? document : entry
    ),
    timeline: prependTimelineEvent(candidate.timeline, timelineEvent),
    activityTimeline: prependActivityTimelineEvent(
      candidate.activityTimeline ?? [],
      activityEvent
    ),
  };
}

export function applyDocumentDelete(
  candidate: Candidate,
  document: CandidateDocument,
  actor: WorkflowActor
): Candidate {
  const activityEvent = buildDocumentDeletedTimelineEvent(candidate, document, actor.userName);
  const timelineEvent = {
    id: `tl-doc-${Date.now()}`,
    title: "Document Deleted",
    description: `${document.label} removed from profile`,
    date: new Date().toISOString().slice(0, 10),
  };

  emitDocumentFeedEvent(
    "candidate_document_deleted",
    { candidate, actor, documentLabel: document.label },
    `deleted ${document.label}`
  );

  return {
    ...candidate,
    documents: candidate.documents.filter((entry) => entry.id !== document.id),
    timeline: prependTimelineEvent(candidate.timeline, timelineEvent),
    activityTimeline: prependActivityTimelineEvent(
      candidate.activityTimeline ?? [],
      activityEvent
    ),
  };
}
