import { create } from "zustand";

export type ThemePreference = "dark" | "light" | "system";

interface ThemeStore {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

/**
 * In-memory theme state shared by every hook instance on the page.
 * Persistence lives in `useThemePreference`; this store only prevents header,
 * settings and toasts from drifting apart.
 */
export const useThemeStore = create<ThemeStore>((set) => ({
  preference: "dark",
  setPreference: (preference) => set({ preference }),
}));
