import type {
  Application,
  ApplicationOwner,
  ApplicationSource,
  ApplicationStatus,
} from "@/features/applications/types/application.types";
import {
  logApplicationRepositoryCreate,
  logApplicationRepositoryCreateError,
  logApplicationRepositoryCreateSuccess,
} from "@/features/integrations/services/google-sheets-import.diagnostics";
import { phonesMatch } from "@/lib/duplicate-detection/normalize-phone";
import {
  deleteEntityPayloads,
  listEntityPayloads,
  upsertEntityPayloads,
} from "@/lib/local-db/store";
import { RepositoryError } from "@/lib/repositories/errors/repository.error";

export interface ApplicationDuplicateMatch {
  applicationId: string;
  matchedBy: "phone" | "email";
  fullName: string;
}

export interface CreateApplicationInput {
  fullName: string;
  phone: string;
  email: string;
  vacancy: string;
  source: ApplicationSource;
  questionnaire: Record<string, string>;
  importedAt?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parsePayload<T>(payload: string): T | null {
  try {
    return JSON.parse(payload) as T;
  } catch {
    return null;
  }
}

function isApplication(value: unknown): value is Application {
  const record = asRecord(value);
  return (
    record !== null &&
    typeof record.id === "string" &&
    typeof record.candidateName === "string" &&
    typeof record.candidatePhone === "string"
  );
}

async function readApplications(): Promise<Application[]> {
  const rows = await listEntityPayloads("applications");

  return rows
    .map((row) => parsePayload<unknown>(row.payload))
    .filter(isApplication)
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt));
}

async function writeApplication(application: Application): Promise<void> {
  await upsertEntityPayloads("applications", [
    {
      entityId: application.id,
      payload: JSON.stringify(application),
      updatedAt: new Date().toISOString(),
    },
  ]);
}

async function resolveOwner(userId: string): Promise<ApplicationOwner> {
  const rows = await listEntityPayloads("users");
  const user = rows
    .map((row) => parsePayload<Record<string, unknown>>(row.payload))
    .find((entry) => entry?.id === userId);

  const fullName =
    typeof user?.fullName === "string" && user.fullName.trim()
      ? user.fullName
      : typeof user?.email === "string" && user.email.trim()
        ? user.email
        : userId;

  return {
    id: userId,
    name: fullName,
    initials: fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join(""),
    avatarColor:
      typeof user?.avatarColor === "string" && user.avatarColor
        ? user.avatarColor
        : "bg-primary/15 text-primary",
  };
}

function findDuplicateIn(
  applications: Application[],
  input: { phone?: string; email?: string }
): ApplicationDuplicateMatch | null {
  const phone = input.phone?.trim() ?? "";
  if (phone) {
    const phoneMatch = applications.find((app) => phonesMatch(app.candidatePhone, phone));
    if (phoneMatch) {
      return {
        applicationId: phoneMatch.id,
        matchedBy: "phone",
        fullName: phoneMatch.candidateName,
      };
    }
  }

  const email = input.email?.trim().toLowerCase() ?? "";
  if (email) {
    const emailMatch = applications.find(
      (app) => app.candidateEmail.trim().toLowerCase() === email
    );
    if (emailMatch) {
      return {
        applicationId: emailMatch.id,
        matchedBy: "email",
        fullName: emailMatch.candidateName,
      };
    }
  }

  return null;
}

export const applicationRepository = {
  async getAll(): Promise<Application[]> {
    return readApplications();
  },

  async getById(id: string): Promise<Application | null> {
    const applications = await readApplications();
    return applications.find((application) => application.id === id) ?? null;
  },

  async create(input: CreateApplicationInput): Promise<Application> {
    const debugEntry = logApplicationRepositoryCreate({
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      vacancy: input.vacancy,
      source: input.source,
      questionnaire: input.questionnaire,
    });

    try {
      const duplicate = await applicationRepository.findDuplicate({
        phone: input.phone,
        email: input.email,
      });
      if (duplicate) {
        throw new RepositoryError(
          "APPLICATION_DUPLICATE",
          `Duplicate application matched by ${duplicate.matchedBy}`,
          duplicate
        );
      }

      const now = input.importedAt ?? new Date().toISOString();
      const id = crypto.randomUUID();
      const application: Application = {
        id,
        candidateName: input.fullName.trim() || "Unknown",
        candidateEmail: input.email.trim().toLowerCase(),
        candidatePhone: input.phone.trim(),
        positionTitle: input.vacancy.trim() || "Unassigned",
        department: "",
        submittedAt: now,
        status: "new" as ApplicationStatus,
        source: input.source,
        owner: null,
        assignedAt: null,
        questionnaireAnswers: Object.entries(input.questionnaire).map(
          ([questionKey, answer], index) => ({
            id: `q-${index}-${questionKey}`,
            questionKey,
            answer: String(answer ?? ""),
          })
        ),
        activity: [
          {
            id: `activity-imported-${id}`,
            type: "imported",
            messageKey: "applicationImported",
            timestamp: now,
          },
        ],
        isNew: true,
        candidateId: null,
        importedAt: now,
      };

      await writeApplication(application);
      logApplicationRepositoryCreateSuccess(debugEntry, {
        id: application.id,
        candidateName: application.candidateName,
      });
      return application;
    } catch (error) {
      logApplicationRepositoryCreateError(debugEntry, error);
      throw error;
    }
  },

  async takeIntoWork(
    applicationId: string,
    ownerId: string,
    candidateId: string
  ): Promise<Application> {
    const existing = await applicationRepository.getById(applicationId);
    if (!existing) {
      throw new RepositoryError("APPLICATION_NOT_FOUND", "Application not found");
    }
    if (existing.owner) {
      throw new RepositoryError("APPLICATION_ALREADY_ASSIGNED", "Application is already assigned");
    }

    const updated: Application = {
      ...existing,
      owner: await resolveOwner(ownerId),
      candidateId,
      status: "assigned",
      assignedAt: new Date().toISOString(),
      isNew: false,
    };
    await writeApplication(updated);
    return updated;
  },

  async reassignOwner(applicationId: string, ownerId: string): Promise<Application> {
    const existing = await applicationRepository.getById(applicationId);
    if (!existing) {
      throw new RepositoryError("APPLICATION_NOT_FOUND", "Application not found");
    }

    const updated: Application = {
      ...existing,
      owner: await resolveOwner(ownerId),
      status: "assigned",
      assignedAt: existing.assignedAt ?? new Date().toISOString(),
      isNew: false,
    };
    await writeApplication(updated);
    return updated;
  },

  async updateStatus(applicationId: string, status: ApplicationStatus): Promise<void> {
    const existing = await applicationRepository.getById(applicationId);
    if (!existing) {
      throw new RepositoryError("APPLICATION_NOT_FOUND", "Application not found");
    }

    await writeApplication({
      ...existing,
      status,
      isNew: status === "new",
    });
  },

  /** Removes only application records; candidates and every other kind are untouched. */
  async clearAll(): Promise<void> {
    await deleteEntityPayloads("applications");
  },

  async findDuplicate(input: {
    phone?: string;
    email?: string;
  }): Promise<ApplicationDuplicateMatch | null> {
    return findDuplicateIn(await readApplications(), input);
  },

  async findDuplicatesForRows(
    rows: Array<{ phone?: string; email?: string }>
  ): Promise<Array<ApplicationDuplicateMatch | null>> {
    const applications = await readApplications();
    return rows.map((input) => findDuplicateIn(applications, input));
  },
};
