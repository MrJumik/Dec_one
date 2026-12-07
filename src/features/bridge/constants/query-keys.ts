export const bridgeApiKeyKeys = {
  all: ["bridge-api-keys"] as const,
  list: () => [...bridgeApiKeyKeys.all, "list"] as const,
};
