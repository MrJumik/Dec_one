import { create } from "zustand";

interface BreadcrumbLabelsStore {
  labels: Record<string, string>;
  setLabel: (pathname: string, label: string) => void;
  clearLabel: (pathname: string) => void;
}

export const useBreadcrumbLabelsStore = create<BreadcrumbLabelsStore>((set) => ({
  labels: {},

  setLabel: (pathname, label) => {
    set((state) => ({
      labels: { ...state.labels, [pathname]: label },
    }));
  },

  clearLabel: (pathname) => {
    set((state) => {
      if (!state.labels[pathname]) {
        return state;
      }

      const next = { ...state.labels };
      delete next[pathname];
      return { labels: next };
    });
  },
}));
