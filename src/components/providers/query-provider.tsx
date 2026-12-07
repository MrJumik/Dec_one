"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { createAppQueryClient, setQueryClient } from "@/lib/query/query-client";

interface QueryProviderProps {
  children: ReactNode;
}

function QueryProvider({ children }: QueryProviderProps) {
  const [client] = useState(() => {
    const queryClient = createAppQueryClient();
    setQueryClient(queryClient);
    return queryClient;
  });

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export { QueryProvider };
