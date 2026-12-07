"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import type { Role } from "@/features/auth/types/auth.types";
import { RoleSelectItems } from "@/features/users/components/role-select-items";
import {
  DEPARTMENT_OPTIONS,
  TEAM_LEAD_OPTIONS,
} from "@/features/users/constants/mock-users";
import type { ManagedUser, UpdateManagedUserInput } from "@/features/users/types/user.types";
import {
  showsDepartmentField,
  showsTeamLeadField,
} from "@/lib/validations/user.schema";
import { splitFullName } from "@/features/users/utils/user-helpers";

interface ValidationMessages {
  firstNameRequired: string;
  lastNameRequired: string;
  emailRequired: string;
  emailInvalid: string;
  phoneRequired: string;
  roleRequired: string;
  teamLeadRequired: string;
  departmentRequired: string;
}

function createEditUserSchema(messages: ValidationMessages) {
  return z
    .object({
      firstName: z.string().min(1, messages.firstNameRequired),
      lastName: z.string().min(1, messages.lastNameRequired),
      email: z.string().min(1, messages.emailRequired).email(messages.emailInvalid),
      phone: z.string().min(1, messages.phoneRequired),
      role: z.string().min(1, messages.roleRequired),
      department: z.string().optional(),
      teamLead: z.string().optional(),
    })
    .superRefine((values, context) => {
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

type EditUserFormValues = z.infer<ReturnType<typeof createEditUserSchema>>;

interface UserDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: ManagedUser;
  onSubmit: (input: UpdateManagedUserInput) => Promise<void> | void;
}

function getDefaults(user: ManagedUser): EditUserFormValues {
  const { firstName, lastName } = splitFullName(user.fullName);

  return {
    firstName,
    lastName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    department: user.department,
    teamLead: user.teamLead ?? TEAM_LEAD_OPTIONS[0],
  };
}

function UserDrawer({ open, onOpenChange, user, onSubmit }: UserDrawerProps) {
  const t = useTranslations("users");
  const tFields = useTranslations("profile.fields");
  const tLabels = useTranslations("common.labels");
  const tActions = useTranslations("common.actions");
  const tValidation = useTranslations("users.validation");
  const editUserSchema = useMemo(
    () =>
      createEditUserSchema({
        firstNameRequired: tValidation("firstNameRequired"),
        lastNameRequired: tValidation("lastNameRequired"),
        emailRequired: tValidation("emailRequired"),
        emailInvalid: tValidation("emailInvalid"),
        phoneRequired: tValidation("phoneRequired"),
        roleRequired: tValidation("roleRequired"),
        teamLeadRequired: tValidation("teamLeadRequired"),
        departmentRequired: tValidation("departmentRequired"),
      }),
    [tValidation]
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: getDefaults(user),
  });

  const selectedRole = watch("role");
  const showDepartment = showsDepartmentField(selectedRole);
  const showTeamLead = showsTeamLeadField(selectedRole);

  useEffect(() => {
    if (open) {
      reset(getDefaults(user));
    }
  }, [open, reset, user]);

  const handleFormSubmit = async (values: EditUserFormValues) => {
    const fullName = `${values.firstName.trim()} ${values.lastName.trim()}`.trim();

    await onSubmit({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      fullName,
      email: values.email,
      phone: values.phone.trim(),
      role: values.role,
      department: values.department ?? "",
      teamLead: values.role === "recruiter" ? (values.teamLead ?? null) : null,
    });
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col border-border bg-card p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle>{t("editUser")}</SheetTitle>
          <SheetDescription>{t("editDescription")}</SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          className="flex flex-1 flex-col overflow-y-auto px-6 py-6"
          noValidate
        >
          <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit-firstName">{tFields("firstName")}</Label>
              <Input id="edit-firstName" className="rounded-xl" {...register("firstName")} />
              {errors.firstName ? (
                <p className="text-sm text-destructive">{errors.firstName.message}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-lastName">{tFields("lastName")}</Label>
              <Input id="edit-lastName" className="rounded-xl" {...register("lastName")} />
              {errors.lastName ? (
                <p className="text-sm text-destructive">{errors.lastName.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-email">{tLabels("email")}</Label>
            <Input id="edit-email" type="email" className="rounded-xl" {...register("email")} />
            {errors.email ? (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-phone">{tLabels("phone")}</Label>
            <Input id="edit-phone" type="tel" className="rounded-xl" {...register("phone")} />
            {errors.phone ? (
              <p className="text-sm text-destructive">{errors.phone.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>{tLabels("role")}</Label>
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={(value) => field.onChange(value as Role)}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <RoleSelectItems />
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          {showDepartment ? (
            <div className="space-y-2">
              <Label>{tFields("department")}</Label>
              <Controller
                name="department"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DEPARTMENT_OPTIONS.map((department) => (
                        <SelectItem key={department} value={department}>
                          {department}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.department ? (
                <p className="text-sm text-destructive">{errors.department.message}</p>
              ) : null}
            </div>
          ) : null}

          {showTeamLead ? (
            <div className="space-y-2">
              <Label>{tLabels("teamLead")}</Label>
              <Controller
                name="teamLead"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEAM_LEAD_OPTIONS.map((teamLead) => (
                        <SelectItem key={teamLead} value={teamLead}>
                          {teamLead}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.teamLead ? (
                <p className="text-sm text-destructive">{errors.teamLead.message}</p>
              ) : null}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => onOpenChange(false)}
            >
              {tActions("cancel")}
            </Button>
            <Button type="submit" className="rounded-xl" disabled={isSubmitting}>
              {isSubmitting ? (
                <Spinner size="sm" className="text-primary-foreground" />
              ) : (
                tActions("save")
              )}
            </Button>
          </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export { UserDrawer };
