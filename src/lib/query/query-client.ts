import { QueryClient } from "@tanstack/react-query";

import { QUERY_DEFAULTS } from "@/config/query-defaults";

let queryClient: QueryClient | null = null;

export function createAppQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: QUERY_DEFAULTS });
}

export function getQueryClient(): QueryClient {
  if (!queryClient) {
    queryClient = createAppQueryClient();
  }
  return queryClient;
}

/** @internal Used by QueryProvider to register the client instance. */
export function setQueryClient(client: QueryClient): void {
  queryClient = client;
}

/** @internal Tests only */
export function resetQueryClientForTests(): void {
  queryClient = null;
}
