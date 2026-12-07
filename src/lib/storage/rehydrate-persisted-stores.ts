import { useActivityFeedStore } from "@/features/activity-feed/stores/activity-feed.store";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import { useCandidateFieldsStore } from "@/features/candidate-fields/stores/candidate-fields.store";
import { useNotificationsStore } from "@/features/notifications/stores/notifications.store";
import { usePositionsStore } from "@/features/positions/stores/positions.store";
import { useProfileStore } from "@/features/profile/stores/profile.store";
import { useReferralsStore } from "@/features/referrals/stores/referrals.store";
import { useSettingsStore } from "@/features/settings/stores/settings.store";
import { useTasksStore } from "@/features/tasks/stores/tasks.store";
import { useUsersStore } from "@/features/users/stores/users.store";
import { useWorkflowStore } from "@/features/workflow/stores/workflow.store";
import { useAccessControlStore } from "@/lib/access-control/store";
import { usePresentationDataStore } from "@/lib/demo/stores/presentation-data.store";

const PERSISTED_STORES = [
  useAccessControlStore,
  usePresentationDataStore,
  useCandidateExtensionsStore,
  useActivityFeedStore,
  useCandidateFieldsStore,
  useNotificationsStore,
  usePositionsStore,
  useProfileStore,
  useReferralsStore,
  useSettingsStore,
  useTasksStore,
  useUsersStore,
  useWorkflowStore,
] as const;

async function rehydratePersistedStores(): Promise<void> {
  await Promise.all(PERSISTED_STORES.map((store) => store.persist.rehydrate()));
}

export { PERSISTED_STORES, rehydratePersistedStores };
