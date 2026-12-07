"use client";

import { useApplicationSeenStore } from "@/features/applications/stores/application-seen.store";
import { useApplicationsQuery } from "@/features/applications/hooks/use-applications";
import { useMounted } from "@/hooks/use-mounted";

function useIsNewApplication(applicationId: string): boolean {
  const mounted = useMounted();
  const { data: applications } = useApplicationsQuery();
  const application = applications?.find((app) => app.id === applicationId);
  const isSeen = useApplicationSeenStore((state) => state.isSeen(applicationId));

  if (!application) {
    return false;
  }

  return mounted && application.isNew && !application.owner && !isSeen;
}

export { useIsNewApplication };
