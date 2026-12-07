"use client";

import { PriorityBadge } from "@/components/shared/priority-badge";
import type { OpenVacancyItem } from "@/features/dashboard/types/dashboard.types";

interface OpenVacanciesListProps {
  vacancies: OpenVacancyItem[];
}

function OpenVacanciesList({ vacancies }: OpenVacanciesListProps) {
  return (
    <ul className="space-y-2">
      {vacancies.map((vacancy) => (
        <li
          key={vacancy.id}
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{vacancy.position}</p>
            <p className="text-xs text-muted-foreground">
              {vacancy.department} · {vacancy.daysOpen} days open · {vacancy.candidates} candidates
            </p>
          </div>
          <PriorityBadge priority={vacancy.priority} size="sm" />
        </li>
      ))}
    </ul>
  );
}

export { OpenVacanciesList };
