"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslations } from "next-intl";

import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import type { CreateManagedUserInput } from "@/features/users/types/user.types";
import {
  createUserSchema,
  showsDepartmentField,
  showsTeamLeadField,
  type CreateUserFormValues,
} from "@/lib/validations/user.schema";

const DEFAULT_VALUES: CreateUserFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  role: "recruiter",
  department: DEPARTMENT_OPTIONS[0],
  teamLead: TEAM_LEAD_OPTIONS[0],
  password: "",
  confirmPassword: "",
};

interface CreateUserDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreateManagedUserInput) => Promise<void> | void;
}

function CreateUserDrawer({ open, onOpenChange, onSubmit }: CreateUserDrawerProps) {
  const t = useTranslations("users");
  const tFields = useTranslations("profile.fields");
  const tLabels = useTranslations("common.labels");
  const tActions = useTranslations("common.actions");
  const tSecurity = useTranslations("profile.security");
  const tPlaceholders = useTranslations("users.placeholders");
  const tValidation = useTranslations("users.validation");
  const schema = useMemo(
    () =>
      createUserSchema({
        roleRequired: tValidation("roleRequired"),
        firstNameRequired: tValidation("firstNameRequired"),
        lastNameRequired: tValidation("lastNameRequired"),
        emailRequired: tValidation("emailRequired"),
        emailInvalid: tValidation("emailInvalid"),
        phoneRequired: tValidation("phoneRequired"),
        passwordMinLength: tValidation("passwordMinLength"),
        confirmPasswordRequired: tValidation("confirmPasswordRequired"),
        passwordMismatch: tValidation("passwordMismatch"),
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
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
  });

  const selectedRole = watch("role");
  const showDepartment = showsDepartmentField(selectedRole);
  const showTeamLead = showsTeamLeadField(selectedRole);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset(DEFAULT_VALUES);
    }
    onOpenChange(nextOpen);
  };

  const handleFormSubmit = async (values: CreateUserFormValues) => {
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
      password: values.password,
    });

    reset(DEFAULT_VALUES);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col border-border bg-card p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle>{t("createUser")}</SheetTitle>
          <SheetDescription>{t("createDescription")}</SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6">
          <form
            id="create-user-form"
            onSubmit={handleSubmit(handleFormSubmit)}
            className="space-y-5 py-6"
            noValidate
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">{tFields("firstName")}</Label>
                <Input
                  id="firstName"
                  autoComplete="given-name"
                  className="rounded-xl"
                  aria-invalid={!!errors.firstName}
                  {...register("firstName")}
                />
                {errors.firstName ? (
                  <p className="text-sm text-destructive">{errors.firstName.message}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">{tFields("lastName")}</Label>
                <Input
                  id="lastName"
                  autoComplete="family-name"
                  className="rounded-xl"
                  aria-invalid={!!errors.lastName}
                  {...register("lastName")}
                />
                {errors.lastName ? (
                  <p className="text-sm text-destructive">{errors.lastName.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{tLabels("email")}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                className="rounded-xl"
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">{tLabels("phone")}</Label>
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                placeholder={tPlaceholders("phone")}
                className="rounded-xl"
                aria-invalid={!!errors.phone}
                {...register("phone")}
              />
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
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value as Role)}
                  >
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
                        <SelectValue placeholder={tPlaceholders("selectDepartment")} />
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
                        <SelectValue placeholder={tPlaceholders("selectTeamLead")} />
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

            <div className="space-y-2">
              <Label htmlFor="password">{tSecurity("newPassword")}</Label>
              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <PasswordInput
                    id="password"
                    autoComplete="new-password"
                    inputClassName="rounded-xl pl-9"
                    aria-invalid={!!errors.password}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
              {errors.password ? (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">{tSecurity("confirmPassword")}</Label>
              <Controller
                name="confirmPassword"
                control={control}
                render={({ field }) => (
                  <PasswordInput
                    id="confirmPassword"
                    autoComplete="new-password"
                    inputClassName="rounded-xl pl-9"
                    aria-invalid={!!errors.confirmPassword}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
              {errors.confirmPassword ? (
                <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
              ) : null}
            </div>
          </form>
        </ScrollArea>

        <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={() => handleOpenChange(false)}
          >
            {tActions("cancel")}
          </Button>
          <Button
            type="submit"
            form="create-user-form"
            className="rounded-xl"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Spinner size="sm" className="text-primary-foreground" />
            ) : (
              t("createUser")
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export { CreateUserDrawer };
