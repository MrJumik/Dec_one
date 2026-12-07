export {
  isPresentationMode,
  isDemoMode,
  isDataQueryEnabled,
  shouldBypassExternalServices,
} from "@/lib/demo/config";
export { bootstrapPresentationData } from "@/lib/demo/bootstrap";
export {
  getDemoApplications,
  getDemoApplicationById,
  updateDemoApplication,
  takeDemoApplicationIntoWork,
} from "@/lib/demo/demo-applications.store";
export { resetPresentationDemoData } from "@/lib/demo/reset-presentation-data";
export {
  getDemoCandidatesList,
  getDemoCandidateById,
  addDemoCandidate,
  updateDemoCandidate,
  removeDemoCandidate,
  getDemoCandidatesSnapshot,
} from "@/lib/demo/demo-data.provider";
export {
  syncCandidateInCache,
  syncCandidateListCache,
  syncApplicationInCache,
  syncApplicationListCache,
} from "@/lib/demo/sync-query-cache";
export { DEMO_APPLICATIONS } from "@/lib/demo/seeds/demo-applications.seed";
export { DEMO_CANDIDATES } from "@/lib/demo/seeds/demo-candidates.seed";
export { DEMO_POSITIONS, DEMO_VACANCY_TITLES } from "@/lib/demo/seeds/demo-vacancies.seed";
export {
  DEMO_AUTH_ACCOUNTS,
  DEMO_MANAGED_USERS,
  DEMO_RECRUITER_NAMES,
  DEMO_PASSWORD,
} from "@/lib/demo/seeds/demo-users.seed";
export {
  DEMO_RECRUITER_WORKLOAD,
  DEMO_TEAM_PERFORMANCE,
  getDemoDashboardStats,
  buildDemoRecruiterWorkload,
} from "@/lib/demo/seeds/demo-statistics.seed";
