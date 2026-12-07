"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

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
import { onboardingFormSchema } from "@/features/candidates/constants/onboarding-form.schema";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  isOnboardingBookingType,
  isOnboardingEmploymentType,
  isOnboardingYesNo,
  ONBOARDING_BOOKING_TYPES,
  ONBOARDING_EMPLOYMENT_TYPES,
  ONBOARDING_YES_NO_OPTIONS,
  type OnboardingFormValues,
} from "@/features/candidates/types/onboarding-form.types";
import { buildOnboardingFormDefaults } from "@/features/candidates/utils/onboarding-form-defaults";
import { buildCorporateEmail } from "@/features/candidates/utils/corporate-email";
import {
  buildOnboardingExportPayload,
  downloadOnboardingFile,
  type OnboardingFieldLabels,
  type OnboardingOptionLabels,
} from "@/features/candidates/utils/onboarding-export";
import { PositionDatePicker } from "@/features/positions/components/position-date-picker";
import { usePositionsStore } from "@/features/positions/stores/positions.store";
import { cn } from "@/lib/utils";

interface OnboardingDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
}

interface FormFieldProps {
  label: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

function FormField({ label, error, required, className, children }: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs font-medium text-muted-foreground">
        {label}
        {required ? <span className="ml-0.5 text-destructive">*</span> : null}
      </Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </h3>
  );
}

function OnboardingDrawer({ open, onOpenChange, candidate }: OnboardingDrawerProps) {
  const t = useTranslations("candidates.automation.onboarding");
  const tForm = useTranslations("candidates.automation.onboarding.form");
  const tActions = useTranslations("common.actions");

  const vacancy = usePositionsStore((state) =>
    candidate.vacancyId ? state.getPosition(candidate.vacancyId) : undefined
  );

  const defaults = useMemo(
    () => buildOnboardingFormDefaults(candidate, vacancy),
    [candidate, vacancy]
  );

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingFormSchema),
    defaultValues: defaults,
  });

  const [step, setStep] = useState<"type" | "details">("type");

  useEffect(() => {
    if (open) {
      reset(defaults);
      setStep("type");
    }
  }, [defaults, open, reset]);

  const employmentType = watch("employmentType");
  const booking = watch("booking");
  const leaveWithoutPay = watch("leaveWithoutPay");
  const fullName = watch("fullName");
  const email = watch("email");
  const corporateEmail = buildCorporateEmail(fullName);

  const handleSelectType = (type: (typeof ONBOARDING_EMPLOYMENT_TYPES)[number]) => {
    setValue("employmentType", type);
    setStep("details");
  };

  const fieldLabels: OnboardingFieldLabels = {
    fullName: tForm("fields.fullName"),
    registrationDate: tForm("fields.registrationDate"),
    registrationTime: tForm("fields.registrationTime"),
    location: tForm("fields.location"),
    department: tForm("fields.department"),
    team: tForm("fields.team"),
    position: tForm("fields.position"),
    manager: tForm("fields.manager"),
    vt: tForm("fields.vt"),
    email: tForm("fields.email"),
    phone: tForm("fields.phone"),
    accessPass: tForm("fields.accessPass"),
    recruiter: tForm("fields.recruiter"),
    employmentType: tForm("fields.employmentType"),
    booking: tForm("fields.booking"),
    leaveWithoutPay: tForm("fields.leaveWithoutPay"),
    securityJiraLink: tForm("fields.securityJiraLink"),
  };

  const optionLabels: OnboardingOptionLabels = {
    employmentType: {
      office: tForm("options.employmentType.office"),
      onTime: tForm("options.employmentType.onTime"),
    },
    booking: {
      none: tForm("options.booking.none"),
      standard: tForm("options.booking.standard"),
      withViolation: tForm("options.booking.withViolation"),
    },
    leaveWithoutPay: {
      yes: tForm("options.leaveWithoutPay.yes"),
      no: tForm("options.leaveWithoutPay.no"),
    },
  };

  const onSubmit = handleSubmit((values) => {
    try {
      const payload = buildOnboardingExportPayload(
        values,
        fieldLabels,
        optionLabels,
        candidate.id
      );

      downloadOnboardingFile(payload);
      toast.success(tForm("toast.downloaded"));
      onOpenChange(false);
    } catch {
      toast.error(tForm("toast.error"));
    }
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden border-border bg-card p-0 sm:max-w-[640px]"
      >
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <SheetTitle className="text-lg font-semibold">{t("title")}</SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>

        {step === "type" ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div className="space-y-1">
                <SectionTitle>{tForm("stepTypeTitle")}</SectionTitle>
                <p className="text-sm text-muted-foreground">{tForm("stepTypeDescription")}</p>
              </div>
              <div className="grid gap-2">
                {ONBOARDING_EMPLOYMENT_TYPES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleSelectType(option)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border border-border/80 bg-card/50 p-4 text-left transition-colors hover:border-primary/50 hover:bg-primary/5",
                      employmentType === option && "border-primary/60 bg-primary/5"
                    )}
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                      {option === "office" ? "1" : "2"}
                    </span>
                    <span className="space-y-0.5">
                      <span className="block text-sm font-semibold text-foreground">
                        {optionLabels.employmentType[option]}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {tForm(`typeOptions.${option}` as never)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => onOpenChange(false)}
              >
                {tActions("cancel")}
              </Button>
            </div>
          </div>
        ) : (
        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <SectionTitle>{tForm("sections.candidate")}</SectionTitle>

            <FormField
              label={fieldLabels.fullName}
              error={errors.fullName ? tForm("validation.required") : undefined}
            >
              <Input {...register("fullName")} className="rounded-xl" />
            </FormField>

            <FormField label={fieldLabels.phone}>
              <Input type="tel" {...register("phone")} className="rounded-xl" />
            </FormField>

            <FormField label={fieldLabels.email} error={errors.email ? tForm("validation.emailInvalid") : undefined}>
              <Input type="email" {...register("email")} className="rounded-xl" />
              <p className="mt-1 text-[11px] text-muted-foreground">
                {tForm("emailHint", { email: corporateEmail || email || "—" })}
              </p>
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={fieldLabels.registrationDate}
                required
                error={errors.registrationDate ? tForm("validation.dateRequired") : undefined}
              >
                <Controller
                  control={control}
                  name="registrationDate"
                  render={({ field }) => (
                    <PositionDatePicker
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={tForm("placeholders.registrationDate")}
                    />
                  )}
                />
              </FormField>

              <FormField
                label={fieldLabels.registrationTime}
                error={errors.registrationTime ? tForm("validation.timeInvalid") : undefined}
              >
                <Input type="time" {...register("registrationTime")} className="rounded-xl" />
              </FormField>
            </div>

            <SectionTitle>{tForm("sections.vacancy")}</SectionTitle>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={fieldLabels.location}>
                <Input {...register("location")} className="rounded-xl" />
              </FormField>
              <FormField label={fieldLabels.department}>
                <Input {...register("department")} className="rounded-xl" />
              </FormField>
              <FormField label={fieldLabels.team}>
                <Input {...register("team")} className="rounded-xl" />
              </FormField>
              <FormField label={fieldLabels.position}>
                <Input {...register("position")} className="rounded-xl" />
              </FormField>
              <FormField label={fieldLabels.manager}>
                <Input {...register("manager")} className="rounded-xl" />
              </FormField>
              <FormField label={fieldLabels.vt}>
                <Input {...register("vt")} className="rounded-xl" />
              </FormField>
              <FormField label={fieldLabels.accessPass}>
                <Input {...register("accessPass")} className="rounded-xl" />
              </FormField>
              <FormField label={fieldLabels.recruiter}>
                <Input {...register("recruiter")} className="rounded-xl" />
              </FormField>
            </div>

            <SectionTitle>{tForm("sections.onboarding")}</SectionTitle>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={fieldLabels.employmentType}>
                <Select
                  value={employmentType}
                  onValueChange={(value) => {
                    if (value && isOnboardingEmploymentType(value)) {
                      setValue("employmentType", value);
                    }
                  }}
                >
                  <SelectTrigger className="w-full rounded-xl">
                    <SelectValue>{optionLabels.employmentType[employmentType]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ONBOARDING_EMPLOYMENT_TYPES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {optionLabels.employmentType[option]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField label={fieldLabels.booking}>
                <Select
                  value={booking}
                  onValueChange={(value) => {
                    if (value && isOnboardingBookingType(value)) {
                      setValue("booking", value);
                    }
                  }}
                >
                  <SelectTrigger className="w-full rounded-xl">
                    <SelectValue>{optionLabels.booking[booking]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ONBOARDING_BOOKING_TYPES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {optionLabels.booking[option]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField label={fieldLabels.leaveWithoutPay}>
                <Select
                  value={leaveWithoutPay}
                  onValueChange={(value) => {
                    if (value && isOnboardingYesNo(value)) {
                      setValue("leaveWithoutPay", value);
                    }
                  }}
                >
                  <SelectTrigger className="w-full rounded-xl">
                    <SelectValue>{optionLabels.leaveWithoutPay[leaveWithoutPay]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ONBOARDING_YES_NO_OPTIONS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {optionLabels.leaveWithoutPay[option]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField label={fieldLabels.securityJiraLink}>
                <Input {...register("securityJiraLink")} className="rounded-xl" />
              </FormField>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border px-6 py-4">
            <Button
              type="button"
              variant="ghost"
              className="rounded-xl"
              disabled={isSubmitting}
              onClick={() => setStep("type")}
            >
              {tForm("back")}
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                disabled={isSubmitting}
                onClick={() => onOpenChange(false)}
              >
                {tActions("cancel")}
              </Button>
              <Button type="submit" className="rounded-xl" disabled={isSubmitting}>
                {tForm("submit")}
              </Button>
            </div>
          </div>
        </form>
        )}
      </SheetContent>
    </Sheet>
  );
}

export { OnboardingDrawer };
