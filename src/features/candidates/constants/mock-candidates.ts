import { isDemoMode } from "@/lib/demo/config";
import { DEMO_RECRUITER_NAMES } from "@/lib/demo/seeds/demo-users.seed";
import { DEMO_VACANCY_TITLES } from "@/lib/demo/seeds/demo-vacancies.seed";

const LEGACY_POSITION_OPTIONS = [
  "Senior Frontend Developer",
  "Product Manager",
  "UX Designer",
  "DevOps Engineer",
  "Data Analyst",
  "Backend Developer",
  "HR Specialist",
  "QA Engineer",
  "Marketing Manager",
  "Sales Lead",
  "Junior Developer",
  "Engineering Manager",
  "Content Strategist",
  "Security Engineer",
  "Recruiter",
] as const;

const LEGACY_RECRUITER_OPTIONS = ["Alex Morgan", "Jamie Lee", "Sam Taylor"] as const;

export const POSITION_OPTIONS = isDemoMode()
  ? ([...DEMO_VACANCY_TITLES] as unknown as typeof LEGACY_POSITION_OPTIONS)
  : LEGACY_POSITION_OPTIONS;

export const RECRUITER_OPTIONS = isDemoMode()
  ? ([...DEMO_RECRUITER_NAMES] as unknown as typeof LEGACY_RECRUITER_OPTIONS)
  : LEGACY_RECRUITER_OPTIONS;

export const CITY_OPTIONS = ["Kyiv", "Lviv", "Odesa", "Kharkiv", "Dnipro", "Vinnytsia"] as const;

export const DISTRICT_OPTIONS = [
  "Pechersk",
  "Sykhiv",
  "Podil",
  "Holosiiv",
  "Shevchenkivskyi",
  "Prymorskyi",
] as const;
