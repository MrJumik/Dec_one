"use client";

import type { ReactNode } from "react";

import { QueryProvider } from "@/components/providers/query-provider";
import { PresentationModeProvider } from "@/components/providers/presentation-mode-provider";
import { AuthArchitectureProvider } from "@/features/auth/providers/auth-architecture-provider";
import { LocaleSync } from "@/components/providers/locale-sync";
import { StoreHydrationProvider } from "@/components/providers/store-hydration-provider";
import type { Session } from "@/features/auth/types/auth.types";

interface AppProvidersProps {
  children: ReactNode;
  initialSession?: Session | null;
}

function AppProviders({ children, initialSession = null }: AppProvidersProps) {
  return (
    <QueryProvider>
      <PresentationModeProvider>
        <AuthArchitectureProvider initialSession={initialSession}>
          <StoreHydrationProvider>
            <LocaleSync />
            {children}
          </StoreHydrationProvider>
        </AuthArchitectureProvider>
      </PresentationModeProvider>
    </QueryProvider>
  );
}

export { AppProviders };
