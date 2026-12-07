"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

import { useAuth } from "@/features/auth/context/authentication-context";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  canTakeCandidateIntoWork,
  mapUserToCandidateOwner,
  takeCandidateIntoWork,
} from "@/features/candidates/services/candidate-ownership.service";

export function useTakeCandidateIntoWork() {
  const t = useTranslations("candidates.assignment");
  const { user } = useAuth();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const takeIntoWork = useCallback(
    async (candidate: Candidate): Promise<Candidate | undefined> => {
      if (!user || !canTakeCandidateIntoWork(candidate)) {
        return undefined;
      }

      setPendingId(candidate.id);
      try {
        const updated = await takeCandidateIntoWork(
          candidate,
          mapUserToCandidateOwner(user),
          {
            userId: user.id,
            userName: user.fullName,
            userInitials: user.initials,
            userAvatarColor: user.avatarColor ?? "bg-primary",
          }
        );

        if (!updated) {
          toast.error(t("takeFailed"));
          return undefined;
        }

        toast.success(t("takeSuccess"));
        return updated;
      } catch {
        toast.error(t("takeFailed"));
        return undefined;
      } finally {
        setPendingId(null);
      }
    },
    [t, user]
  );

  return {
    takeIntoWork,
    isPending: (candidateId: string) => pendingId === candidateId,
    canTake: (candidate: Candidate) => Boolean(user && canTakeCandidateIntoWork(candidate)),
  };
}
