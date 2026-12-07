"use client";

import { useTranslations } from "next-intl";

import type { QuestionnaireAnswer } from "@/features/applications/types/application.types";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";

interface QuestionnaireAnswersSectionProps {
  answers: QuestionnaireAnswer[];
}

function QuestionnaireAnswersSection({ answers }: QuestionnaireAnswersSectionProps) {
  const t = useTranslations("applications.questionnaire");

  if (answers.length === 0) {
    return (
      <ProfileSection title={t("title")} description={t("description")}>
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      </ProfileSection>
    );
  }

  return (
    <ProfileSection title={t("title")} description={t("description")}>
      <dl className="grid gap-4 sm:grid-cols-2">
        {answers.map((item) => {
          const translatedQuestion = t.has(`questions.${item.questionKey}`)
            ? t(`questions.${item.questionKey}`)
            : item.questionKey;

          return (
            <div
              key={item.id}
              className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3"
            >
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {translatedQuestion}
              </dt>
              <dd className="mt-2 text-sm font-medium text-foreground">{item.answer}</dd>
            </div>
          );
        })}
      </dl>
    </ProfileSection>
  );
}

export { QuestionnaireAnswersSection };
