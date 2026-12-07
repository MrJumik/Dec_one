"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeftIcon, FileTextIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AICandidateIntelligenceSection } from "@/features/applications/components/ai-intelligence/ai-candidate-intelligence-section";
import { ApplicationActivitySection } from "@/features/applications/components/application-activity-section";
import { ApplicationAssignmentSection } from "@/features/applications/components/application-assignment-section";
import { QuestionnaireAnswersSection } from "@/features/applications/components/questionnaire-answers-section";
import { useApplication } from "@/features/applications/hooks/use-application";
import { useApplicationSeenStore } from "@/features/applications/stores/application-seen.store";
import { useDetailBreadcrumbLabel } from "@/hooks/use-detail-breadcrumb-label";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

interface ApplicationDetailPageProps {
  applicationId: string;
}

const STATUS_STYLES = {
  new: "border-info/30 bg-info/10 text-info",
  assigned: "border-primary/30 bg-primary/10 text-primary",
  under_review: "border-warning/30 bg-warning/10 text-warning",
  approved: "border-success/30 bg-success/10 text-success",
  rejected: "border-destructive/30 bg-destructive/10 text-destructive",
  needs_info: "border-primary/30 bg-primary/10 text-primary",
  archived: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
  duplicate: "border-warning/30 bg-warning/10 text-warning",
} as const;

function ApplicationDetailPage({ applicationId }: ApplicationDetailPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("applications");
  const {
    application,
    analysis,
    canTake,
    canReassign,
    showProcessingInfo,
    takeIntoWork,
    reassign,
    recordDecision,
    isLoading,
    isTakingIntoWork,
  } = useApplication(applicationId);

  const markSeen = useApplicationSeenStore((state) => state.markSeen);

  useDetailBreadcrumbLabel(pathname, application?.candidateName);

  useEffect(() => {
    if (application) {
      markSeen(applicationId);
    }
  }, [application, applicationId, markSeen]);

  useEffect(() => {
    if (!isLoading && !application) {
      router.replace(ROUTES.APPLICATIONS);
    }
  }, [application, isLoading, router]);

  if (isLoading || !application) {
    return null;
  }

  return (
    <motion.div
      className="mx-auto max-w-6xl space-y-6 pb-10"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 rounded-xl text-muted-foreground hover:text-foreground"
        render={<Link href={ROUTES.APPLICATIONS} />}
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t("backToList")}
      </Button>

      <div className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm md:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
              <FileTextIcon className="size-7" aria-hidden />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {application.candidateName}
                </h1>
                <Badge
                  variant="outline"
                  className={cn("rounded-lg", STATUS_STYLES[application.status])}
                >
                  {t(`status.${application.status}`)}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {application.positionTitle} · {application.department}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("submitted")}: {format(new Date(application.submittedAt), "PPp")}
              </p>
            </div>
          </div>

          <div className="grid gap-2 text-sm sm:text-right">
            <p className="text-muted-foreground">
              {t("email")}:{" "}
              <span className="font-medium text-foreground">{application.candidateEmail}</span>
            </p>
            <p className="text-muted-foreground">
              {t("phone")}:{" "}
              <span className="font-medium text-foreground">{application.candidatePhone}</span>
            </p>
          </div>
        </div>
      </div>

      <ApplicationAssignmentSection
        application={application}
        canTake={canTake}
        canReassign={canReassign}
        showProcessingInfo={showProcessingInfo}
        isTakingIntoWork={isTakingIntoWork}
        onTakeIntoWork={takeIntoWork}
        onReassign={reassign}
      />

      <ApplicationActivitySection activity={application.activity} />

      <QuestionnaireAnswersSection answers={application.questionnaireAnswers} />

      <AICandidateIntelligenceSection analysis={analysis} onDecision={recordDecision} />
    </motion.div>
  );
}

export { ApplicationDetailPage };
