import { format, subDays } from "date-fns";

import { INITIAL_DEPARTMENTS } from "@/features/positions/constants/mock-positions";
import type { Referral } from "@/features/referrals/types/referral.types";
import { buildReferralTimelineEvent } from "@/features/referrals/services/referral.service";

const REFERRAL_NAMES = [
  { candidate: "Dmytro Horbenko", phone: "+380 67 555 1200", by: "Іван Петренко" },
  { candidate: "Sofiia Marchenko", phone: "+380 50 888 3344", by: "Olena Kovalenko" },
  { candidate: "Artem Polishchuk", phone: "+380 63 222 7788", by: "Andrii Shevchenko" },
  { candidate: "Khrystyna Rudenko", phone: "+380 97 111 9090", by: "Maria Bondarenko" },
  { candidate: "Yaroslav Sydorenko", phone: "+380 66 444 5566", by: "Serhii Tkachenko" },
];

export function buildInitialReferrals(): Referral[] {
  return REFERRAL_NAMES.map((entry, index) => {
    const createdAt = format(subDays(new Date(), index + 1), "yyyy-MM-dd");
    const department = INITIAL_DEPARTMENTS[index % INITIAL_DEPARTMENTS.length]?.name;

    return {
      id: `ref-seed-${index + 1}`,
      createdAt,
      status: index === 0 ? "new" : index === 1 ? "contacted" : "waiting",
      candidateName: entry.candidate,
      candidatePhone: entry.phone,
      recommendedBy: entry.by,
      suggestedPosition: index % 2 === 0 ? "Frontend Developer" : "Product Manager",
      department,
      comment: index % 2 === 0 ? "Strong internal referral after team project." : undefined,
      importSource: "manual" as const,
      timeline: [
        buildReferralTimelineEvent(
          "recommendation_created",
          "Recommendation Created",
          `${entry.candidate} recommended by ${entry.by}.`,
          "System",
          createdAt
        ),
      ],
    };
  });
}
