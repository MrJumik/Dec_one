"use client";

import { useTranslations } from "next-intl";

import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import type { Candidate } from "@/features/candidates/types/candidate.types";

interface CandidateQuestionnaireSectionProps {
  candidate: Candidate;
}

function CandidateQuestionnaireSection({ candidate }: CandidateQuestionnaireSectionProps) {
  const t = useTranslations("candidates.questionnaire");
  const entries = Object.entries(candidate.questionnaire ?? {});

  if (entries.length === 0) {
    return null;
  }

  return (
    <ProfileSection title={t("title")} description={t("description")}>
      <dl className="grid gap-4 sm:grid-cols-2">
        {entries.map(([question, answer]) => (
          <div
            key={question}
            className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3"
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {question}
            </dt>
            <dd className="mt-2 text-sm font-medium text-foreground">{answer}</dd>
          </div>
        ))}
      </dl>
    </ProfileSection>
  );
}

export { CandidateQuestionnaireSection };
