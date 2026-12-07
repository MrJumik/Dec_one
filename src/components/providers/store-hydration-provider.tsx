"use client";

import { useEffect, type ReactNode } from "react";

import { useSession } from "@/features/auth/context/session-context";
import {
  importBrowserEntitiesIntoSqlite,
  loadServerEntitiesIntoStores,
  loadServerProfile,
  startLocalEntitySync,
  stopLocalEntitySync,
} from "@/features/candidates/services/local-entity-sync.service";
import { importBrowserCandidatesIntoSqlite } from "@/features/candidates/services/local-sqlite-import.service";
import { bootstrapPresentationData } from "@/lib/demo/bootstrap";
import { isPresentationMode } from "@/lib/demo/config";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import { rehydratePersistedStores } from "@/lib/storage/rehydrate-persisted-stores";

interface StoreHydrationProviderProps {
  children: ReactNode;
}

function StoreHydrationProvider({ children }: StoreHydrationProviderProps) {
  const { session } = useSession();
  const sessionUserId = session?.user.id ?? null;

  useEffect(() => {
    let active = true;

    void rehydratePersistedStores().then(() => {
      if (!active) return;

      if (isLocalSqliteDriver()) {
        stopLocalEntitySync();
        if (!sessionUserId) return;

        void (async () => {
          await importBrowserCandidatesIntoSqlite();
          await importBrowserEntitiesIntoSqlite();
          if (!active) return;
          await loadServerEntitiesIntoStores();
          await loadServerProfile(sessionUserId);
          if (active) startLocalEntitySync();
        })();
        return;
      }

      if (isPresentationMode()) {
        bootstrapPresentationData();
      }
    });

    return () => {
      active = false;
      stopLocalEntitySync();
    };
  }, [sessionUserId]);

  return children;
}

export { StoreHydrationProvider };
