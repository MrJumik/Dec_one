import { format, parseISO, subDays } from "date-fns";

import {
  ACTIVITY_TIMELINE_EVENT_CONFIG,
} from "@/features/candidates/constants/activity-timeline-config";
import type {
  ActivityTimelineEvent,
  ActivityTimelineEventType,
} from "@/features/candidates/types/activity-timeline.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";

interface MockEventTemplate {
  type: ActivityTimelineEventType;
  title: string;
  description: (candidate: Pick<Candidate, "id" | "fullName" | "position" | "recruiter">) => string;
  user: (candidate: Pick<Candidate, "id" | "fullName" | "position" | "recruiter">) => string;
  daysAgo: number;
  time: string;
}

const EVENT_TEMPLATES: MockEventTemplate[] = [
  {
    type: "candidate_hired",
    title: "Candidate Hired",
    description: (c) => `${c.fullName} accepted the offer and joined the team.`,
    user: () => "Alex Morgan",
    daysAgo: 0,
    time: "09:30 AM",
  },
  {
    type: "offer_sent",
    title: "Offer Sent",
    description: (c) => `Offer letter sent for ${c.position} role.`,
    user: () => "Alex Morgan",
    daysAgo: 2,
    time: "03:15 PM",
  },
  {
    type: "onboarding_created",
    title: "Onboarding Created",
    description: (c) => `Onboarding workflow initiated for ${c.fullName}.`,
    user: (c) => c.recruiter,
    daysAgo: 3,
    time: "11:00 AM",
  },
  {
    type: "documents_uploaded",
    title: "Documents Uploaded",
    description: () => "Passport, ID, and tax documents uploaded to candidate profile.",
    user: (c) => c.fullName,
    daysAgo: 5,
    time: "04:45 PM",
  },
  {
    type: "security_check_approved",
    title: "Security Check Approved",
    description: (c) => `${c.fullName} cleared security background verification.`,
    user: () => "Security Team",
    daysAgo: 7,
    time: "10:20 AM",
  },
  {
    type: "security_check_requested",
    title: "Security Check Requested",
    description: (c) => `Security check task created for ${c.fullName}.`,
    user: (c) => c.recruiter,
    daysAgo: 9,
    time: "02:00 PM",
  },
  {
    type: "interview_completed",
    title: "Interview Completed",
    description: (c) => `Technical interview completed for ${c.position}.`,
    user: () => "Jamie Lee",
    daysAgo: 12,
    time: "03:30 PM",
  },
  {
    type: "interview_scheduled",
    title: "Interview Scheduled",
    description: (c) => `First-round interview scheduled for ${c.position}.`,
    user: (c) => c.recruiter,
    daysAgo: 14,
    time: "09:15 AM",
  },
  {
    type: "recruiter_assigned",
    title: "Recruiter Assigned",
    description: (c) => `${c.recruiter} assigned as primary recruiter.`,
    user: () => "Alex Morgan",
    daysAgo: 16,
    time: "11:45 AM",
  },
  {
    type: "candidate_created",
    title: "Candidate Created",
    description: (c) => `${c.fullName} added to ${c.position} pipeline.`,
    user: (c) => c.recruiter,
    daysAgo: 18,
    time: "10:00 AM",
  },
];

function buildActivityTimelineEvents(
  candidate: Pick<Candidate, "id" | "fullName" | "position" | "recruiter">
): ActivityTimelineEvent[] {
  const baseDate = new Date();

  return EVENT_TEMPLATES.map((template, index) => {
    const config = ACTIVITY_TIMELINE_EVENT_CONFIG[template.type];
    const eventDate = format(subDays(baseDate, template.daysAgo), "yyyy-MM-dd");

    return {
      id: `activity-${candidate.id}-${index}`,
      type: template.type,
      title: template.title,
      description: template.description(candidate),
      date: eventDate,
      time: template.time,
      user: template.user(candidate),
      tone: config.tone,
    };
  });
}

function formatActivityDate(date: string): string {
  return format(parseISO(date), "MMM d, yyyy");
}

export { buildActivityTimelineEvents, formatActivityDate };
