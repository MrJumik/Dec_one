import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  applyReferralArchive,
  applyReferralConversion,
  applyReferralRestore,
  createReferralRecord,
  updateReferralRecord,
} from "@/features/referrals/services/referral.service";
import { defaultCandidateLookup } from "@/features/referrals/services/candidate-lookup.adapter";
import type {
  CreateReferralInput,
  Referral,
} from "@/features/referrals/types/referral.types";
import type { UpdateReferralInput } from "@/features/referrals/services/referral.service";
import { buildInitialReferrals } from "@/features/referrals/utils/referral-seed";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface CreateReferralStoreResult {
  referral: Referral;
  duplicateCandidateId?: string;
}

interface ReferralsStore {
  referrals: Referral[];
  getReferral: (id: string) => Referral | undefined;
  getReferralByCandidateId: (candidateId: string) => Referral | undefined;
  createReferral: (input: CreateReferralInput, actorName: string) => CreateReferralStoreResult;
  updateReferral: (id: string, updates: UpdateReferralInput, actorName: string) => Referral | undefined;
  archiveReferral: (id: string, actorName: string) => Referral | undefined;
  restoreReferral: (id: string, actorName: string) => Referral | undefined;
  deleteReferral: (id: string) => boolean;
  markConverted: (id: string, candidateId: string, actorName: string) => Referral | undefined;
}

export const useReferralsStore = create<ReferralsStore>()(
  persist(
    (set, get) => ({
      referrals: buildInitialReferrals(),

      getReferral: (id) => get().referrals.find((referral) => referral.id === id),

      getReferralByCandidateId: (candidateId) =>
        get().referrals.find(
          (referral) =>
            referral.linkedCandidateId === candidateId ||
            referral.duplicateCandidateId === candidateId
        ),

      createReferral: (input, actorName) => {
        const { referral, duplicateMatch } = createReferralRecord(
          input,
          defaultCandidateLookup,
          actorName
        );

        set((state) => ({ referrals: [referral, ...state.referrals] }));

        return {
          referral,
          duplicateCandidateId: duplicateMatch?.candidateId,
        };
      },

      updateReferral: (id, updates, actorName) => {
        const existing = get().getReferral(id);
        if (!existing) {
          return undefined;
        }

        const updated = updateReferralRecord(existing, updates, defaultCandidateLookup, actorName);

        set((state) => ({
          referrals: state.referrals.map((referral) =>
            referral.id === id ? updated : referral
          ),
        }));

        return updated;
      },

      archiveReferral: (id, actorName) => {
        const existing = get().getReferral(id);
        if (!existing || existing.archivedAt) {
          return undefined;
        }

        const archived = applyReferralArchive(existing, actorName);
        set((state) => ({
          referrals: state.referrals.map((referral) =>
            referral.id === id ? archived : referral
          ),
        }));
        return archived;
      },

      restoreReferral: (id, actorName) => {
        const existing = get().getReferral(id);
        if (!existing || !existing.archivedAt) {
          return undefined;
        }

        const restored = applyReferralRestore(existing, actorName);
        set((state) => ({
          referrals: state.referrals.map((referral) =>
            referral.id === id ? restored : referral
          ),
        }));
        return restored;
      },

      deleteReferral: (id) => {
        const exists = get().getReferral(id);
        if (!exists) {
          return false;
        }

        set((state) => ({
          referrals: state.referrals.filter((referral) => referral.id !== id),
        }));
        return true;
      },

      markConverted: (id, candidateId, actorName) => {
        const existing = get().getReferral(id);
        if (!existing) {
          return undefined;
        }

        const converted = applyReferralConversion(existing, candidateId, actorName);
        set((state) => ({
          referrals: state.referrals.map((referral) =>
            referral.id === id ? converted : referral
          ),
        }));
        return converted;
      },
    }),
    {
      name: STORAGE_KEYS.REFERRALS,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({ referrals: state.referrals }),
    }
  )
);
