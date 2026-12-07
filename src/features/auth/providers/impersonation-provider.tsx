"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";

import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/context/session-context";
import {
  fetchWithImpersonation,
  readImpersonationTokenFromStorage,
} from "@/lib/auth/impersonation-client";
import { IMPERSONATION_STORAGE_KEY } from "@/lib/auth/session-token-types";
import type {
  ImpersonationSessionMeta,
  Session,
  User,
} from "@/features/auth/types/auth.types";

interface ImpersonationContextValue {
  meta: ImpersonationSessionMeta | null;
  isImpersonating: boolean;
  exit: (reason?: "expired") => Promise<void>;
}

const ImpersonationContext = createContext<ImpersonationContextValue | null>(null);

interface ImpersonationProviderProps {
  children: ReactNode;
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function ImpersonationProvider({ children }: ImpersonationProviderProps) {
  const t = useTranslations("impersonation.banner");
  const { setTransientSession } = useSession();
  const [meta, setMeta] = useState<ImpersonationSessionMeta | null>(null);
  const [isExiting, setIsExiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(
    () => typeof window !== "undefined" && Boolean(readImpersonationTokenFromStorage())
  );

  useIsomorphicLayoutEffect(() => {
    const token = readImpersonationTokenFromStorage();
    if (!token) {
      setIsPreparing(false);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const response = await fetchWithImpersonation("/api/impersonation/session");
        if (!response.ok) {
          throw new Error("Impersonation session is invalid or expired.");
        }

        const data = (await response.json()) as { meta: ImpersonationSessionMeta; user: User };
        if (cancelled) {
          return;
        }

        const session: Session = {
          user: data.user,
          accessToken: `impersonation-${data.meta.sessionId}`,
          expiresAt: data.meta.expiresAt,
          impersonation: data.meta,
        };

        setMeta(data.meta);
        setTransientSession(session);
        setIsPreparing(false);
      } catch {
        if (cancelled) {
          return;
        }
        window.sessionStorage.removeItem(IMPERSONATION_STORAGE_KEY);
        setTransientSession(null);
        setIsPreparing(false);
        // The tab must never keep rendering an actor session with a dead token.
        window.location.assign("/dashboard");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [setTransientSession]);

  const exit = useCallback(
    async (reason?: "expired") => {
      setIsExiting(true);
      setError(null);
      try {
        const response = await fetchWithImpersonation("/api/impersonation/exit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(reason ? { reason } : {}),
        });
        if (!response.ok) {
          throw new Error("Unable to end impersonation.");
        }
      } catch {
        setError(t("exitError"));
        setIsExiting(false);
        return;
      }

      window.sessionStorage.removeItem(IMPERSONATION_STORAGE_KEY);
      setMeta(null);
      setTransientSession(null);
      // Full reload restores the actor session from shared browser storage.
      window.location.assign("/dashboard");
    },
    [setTransientSession, t]
  );

  useEffect(() => {
    if (!meta) {
      return;
    }

    const interval = window.setInterval(() => {
      if (Date.parse(meta.expiresAt) <= Date.now()) {
        setError(t("expired"));
        void exit("expired");
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [exit, meta, t]);

  const value = useMemo<ImpersonationContextValue>(
    () => ({ meta, isImpersonating: Boolean(meta), exit }),
    [exit, meta]
  );

  if (isPreparing) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <Spinner className="size-8 text-primary" />
        <p className="text-sm font-medium text-foreground">{t("preparing")}</p>
      </div>
    );
  }

  return (
    <ImpersonationContext.Provider value={value}>
      {meta ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 top-0 z-[5000] flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-b border-amber-400/40 bg-amber-500 px-4 py-2 text-center text-sm font-medium text-amber-950 shadow-lg"
        >
          <span>{t("title")}</span>
          <span className="font-normal">
            {error ??
              t("description", {
                name: meta.targetName,
                time: new Date(meta.expiresAt).toLocaleTimeString(),
              })}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="border-amber-900/40 bg-amber-50 text-amber-950 hover:bg-amber-100"
            disabled={isExiting}
            onClick={() => void exit()}
          >
            {isExiting ? t("exiting") : t("exit")}
          </Button>
        </div>
      ) : null}
      {children}
    </ImpersonationContext.Provider>
  );
}

function useImpersonation(): ImpersonationContextValue {
  const context = useContext(ImpersonationContext);
  if (!context) {
    throw new Error("useImpersonation must be used within ImpersonationProvider");
  }
  return context;
}

export { ImpersonationContext, ImpersonationProvider, useImpersonation };
