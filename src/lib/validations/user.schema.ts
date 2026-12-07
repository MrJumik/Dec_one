import { z } from "zod";

import type { Role } from "@/features/auth/types/auth.types";

export interface CreateUserValidationMessages {
  roleRequired: string;
  firstNameRequired: string;
  lastNameRequired: string;
  emailRequired: string;
  emailInvalid: string;
  phoneRequired: string;
  passwordMinLength: string;
  confirmPasswordRequired: string;
  passwordMismatch: string;
  teamLeadRequired: string;
  departmentRequired: string;
}

export function createUserSchema(messages: CreateUserValidationMessages) {
  const roleSchema = z.string().min(1, messages.roleRequired);

  return z
    .object({
      firstName: z.string().min(1, messages.firstNameRequired),
      lastName: z.string().min(1, messages.lastNameRequired),
      email: z.string().min(1, messages.emailRequired).email(messages.emailInvalid),
      phone: z.string().min(1, messages.phoneRequired),
      role: roleSchema,
      department: z.string().optional(),
      teamLead: z.string().optional(),
      password: z.string().min(8, messages.passwordMinLength),
      confirmPassword: z.string().min(1, messages.confirmPasswordRequired),
    })
    .superRefine((values, context) => {
      if (values.password !== values.confirmPassword) {
        context.addIssue({
          code: "custom",
          message: messages.passwordMismatch,
          path: ["confirmPassword"],
        });
      }

      if (values.role === "recruiter" && !values.teamLead) {
        context.addIssue({
          code: "custom",
          message: messages.teamLeadRequired,
          path: ["teamLead"],
        });
      }

      if (showsDepartmentField(values.role as Role) && !values.department) {
        context.addIssue({
          code: "custom",
          message: messages.departmentRequired,
          path: ["department"],
        });
      }
    });
}

export type CreateUserFormValues = z.infer<ReturnType<typeof createUserSchema>>;

export function showsDepartmentField(role: Role): boolean {
  return role === "team_lead" || role === "admin" || role === "super_admin" || role === "hiring_manager";
}

export function showsTeamLeadField(role: Role): boolean {
  return role === "recruiter";
}
