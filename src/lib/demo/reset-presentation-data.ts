"use client";

import { MOCK_ACTIVITY_FEED } from "@/features/activity-feed/constants/mock-activity-feed";
import { useActivityFeedStore } from "@/features/activity-feed/stores/activity-feed.store";
import { useApplicationSeenStore } from "@/features/applications/stores/application-seen.store";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import { useCandidateSeenStore } from "@/features/candidates/stores/candidate-seen.store";
import { MOCK_NOTIFICATIONS } from "@/features/notifications/constants/mock-notifications";
import { useNotificationsStore } from "@/features/notifications/stores/notifications.store";
import { INITIAL_MOCK_POSITIONS } from "@/features/positions/utils/position-helpers";
import { usePositionsStore } from "@/features/positions/stores/positions.store";
import { useReferralsStore } from "@/features/referrals/stores/referrals.store";
import { buildInitialReferrals } from "@/features/referrals/utils/referral-seed";
import { INITIAL_MOCK_TASKS } from "@/features/tasks/utils/task-helpers";
import { useTasksStore } from "@/features/tasks/stores/tasks.store";
import { useWorkflowStore } from "@/features/workflow/stores/workflow.store";
import { seedCandidateExtensions } from "@/lib/demo/demo-data.provider";
import { usePresentationDataStore } from "@/lib/demo/stores/presentation-data.store";
import { PRESENTATION_DEMO_STORAGE_KEYS } from "@/lib/storage/storage-keys";

export function resetPresentationDemoData(): void {
  if (typeof window === "undefined") {
    return;
  }

  for (const key of PRESENTATION_DEMO_STORAGE_KEYS) {
    window.localStorage.removeItem(key);
  }

  usePresentationDataStore.getState().resetToSeedData();
  useCandidateExtensionsStore.getState().resetExtensions();
  seedCandidateExtensions(usePresentationDataStore.getState().candidates);

  useTasksStore.setState({ tasks: INITIAL_MOCK_TASKS });
  usePositionsStore.setState({ positions: INITIAL_MOCK_POSITIONS });
  useWorkflowStore.setState({ revision: 0, lastUpdatedAt: 0 });
  useNotificationsStore.setState({ notifications: MOCK_NOTIFICATIONS });
  useActivityFeedStore.setState({ events: MOCK_ACTIVITY_FEED });
  useReferralsStore.setState({ referrals: buildInitialReferrals() });
  useCandidateSeenStore.setState({ seenIds: {} });
  useApplicationSeenStore.setState({ seenIds: {} });

  window.location.reload();
}
