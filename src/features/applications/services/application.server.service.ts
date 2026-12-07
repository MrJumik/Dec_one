import type { Application } from "@/features/applications/types/application.types";
import { isPresentationMode } from "@/lib/demo/config";
import { getDemoApplicationById } from "@/lib/demo/demo-applications.store";
import { applicationRepository } from "@/lib/repositories";

export async function fetchApplicationByIdServer(id: string): Promise<Application | null> {
  if (isPresentationMode()) {
    return getDemoApplicationById(id);
  }

  return applicationRepository.getById(id);
}
