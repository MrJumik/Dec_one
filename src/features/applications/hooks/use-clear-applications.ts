"use client";

import { useMutation } from "@tanstack/react-query";

import { clearApplications } from "@/features/applications/services/application.service";

function useClearApplications() {
  const mutation = useMutation({
    mutationFn: () => clearApplications(),
  });

  return {
    clear: mutation.mutateAsync,
    isPending: mutation.isPending,
  };
}

export { useClearApplications };
