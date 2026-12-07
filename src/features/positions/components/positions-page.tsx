"use client";

import { useCallback, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { usePermission } from "@/features/auth/context/permission-context";
import { useActiveBase } from "@/features/candidates/hooks/use-active-base";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import { PositionCard } from "@/features/positions/components/position-card";
import { PositionDrawer } from "@/features/positions/components/position-drawer";
import { PositionsHeader } from "@/features/positions/components/positions-header";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import type { CreatePositionInput } from "@/features/positions/types/position.types";
import {
  createPositionFromInput,
  withDerivedHiredCount,
} from "@/features/positions/utils/position-helpers";
import { vacancyMatchesBaseFilter } from "@/features/positions/utils/vacancy-base";
import { fadeIn, staggerContainer } from "@/lib/motion/presets";

function PositionsPage() {
  const prefersReducedMotion = useReducedMotion();
  const canCreatePositions = usePermission("create_positions");
  const allPositions = useScopedPositions();
  const { activeBase } = useActiveBase();
  const { createVacancy } = useWorkflowActions();
  const { candidates } = useCandidatesList();
  const t = useTranslations("positions.toast");

  const positions = useMemo(
    () => allPositions.filter((position) => vacancyMatchesBaseFilter(position, activeBase)),
    [activeBase, allPositions]
  );

  const candidateCountByPosition = useMemo(() => {
    const map = new Map<string, number>();
    for (const position of positions) {
      const count = candidates.filter((c) => c.position === position.name).length;
      map.set(position.id, count);
    }
    return map;
  }, [positions, candidates]);

  const positionsWithHiredCounts = useMemo(
    () => positions.map((position) => withDerivedHiredCount(position, candidates)),
    [candidates, positions]
  );

  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleCreate = useCallback(
    async (input: CreatePositionInput) => {
      if (!canCreatePositions) {
        return;
      }
      await new Promise((r) => setTimeout(r, 500));
      const position = createPositionFromInput(input);
      createVacancy(position);
      toast.success(t("created", { name: position.name }));
    },
    [canCreatePositions, createVacancy, t]
  );

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <PositionsHeader
        onNewPosition={canCreatePositions ? () => setDrawerOpen(true) : undefined}
      />

      <motion.div
        className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
        variants={staggerContainer}
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
      >
        {positionsWithHiredCounts.map((position, index) => (
          <PositionCard
            key={position.id}
            position={position}
            candidateCount={candidateCountByPosition.get(position.id) ?? 0}
            index={index}
          />
        ))}
      </motion.div>

      <PositionDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onSubmit={handleCreate}
      />
    </motion.div>
  );
}

export { PositionsPage };
