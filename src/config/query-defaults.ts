export const QUERY_DEFAULTS = {
  queries: {
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: true,
  },
  mutations: {
    retry: 0,
  },
} as const;
