"use client";

import type { ReactNode } from "react";

interface PresentationModeProviderProps {
  children: ReactNode;
}

function PresentationModeProvider({ children }: PresentationModeProviderProps) {
  return children;
}

export { PresentationModeProvider };
