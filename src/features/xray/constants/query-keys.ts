export const xrayQueryKeys = {
  all: ["xray"] as const,
  history: () => [...xrayQueryKeys.all, "history"] as const,
  analytics: () => [...xrayQueryKeys.all, "analytics"] as const,
};
