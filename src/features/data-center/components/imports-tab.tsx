"use client";

import { ImportSourceCard } from "@/features/data-center/components/import-source-card";
import { useDataCenter } from "@/features/data-center/hooks/use-data-center";

function ImportsTab() {
  const { imports } = useDataCenter();

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {imports.map((source) => (
        <ImportSourceCard key={source.id} source={source} />
      ))}
    </div>
  );
}

export { ImportsTab };
