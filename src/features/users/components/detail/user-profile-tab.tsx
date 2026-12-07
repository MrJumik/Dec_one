"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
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
import { Spinner } from "@/components/ui/spinner";
import { isProtectedRole, type Role } from "@/features/auth/types/auth.types";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { useAuditLogger } from "@/lib/access-control/hooks";
import { RoleSelectItems } from "@/features/users/components/role-select-items";
import {
  DEPARTMENT_OPTIONS,
  TEAM_LEAD_OPTIONS,
} from "@/features/users/constants/mock-users";
import { useUsersStore } from "@/features/users/stores/users.store";
import type { ManagedUser } from "@/features/users/types/user.types";
import {
  showsDepartmentField,
  showsTeamLeadField,
} from "@/lib/validations/user.schema";
import { splitFullName } from "@/features/users/utils/user-helpers";

interface UserProfileTabProps {
  user: ManagedUser;
}

function UserProfileTab({ user }: UserProfileTabProps) {
  const t = useTranslations("users.detail.profile");
  const tFields = useTranslations("profile.fields");
  const tLabels = useTranslations("common.labels");
  const tActions = useTranslations("common.actions");
  const tEmpty = useTranslations("common.empty");

  const updateUser = useUsersStore((state) => state.updateUser);
  const recordAudit = useAuditLogger();
  const displayedRole = useRoleLabel(user.role);
  const protectedUser = isProtectedRole(user.role);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<Role>(user.role);
  const [department, setDepartment] = useState("");
  const [teamLead, setTeamLead] = useState("");

  useEffect(() => {
    const { firstName: first, lastName: last } = splitFullName(user.fullName);
    setFirstName(first);
    setLastName(last);
    setEmail(user.email);
    setPhone(user.phone);
    setRole(user.role);
    setDepartment(user.department);
    setTeamLead(user.teamLead ?? TEAM_LEAD_OPTIONS[0]);
  }, [user]);

  const showDepartment = showsDepartmentField(role);
  const showTeamLead = showsTeamLeadField(role);

  const handleCancel = () => {
    const { firstName: first, lastName: last } = splitFullName(user.fullName);
    setFirstName(first);
    setLastName(last);
    setEmail(user.email);
    setPhone(user.phone);
    setRole(user.role);
    setDepartment(user.department);
    setTeamLead(user.teamLead ?? TEAM_LEAD_OPTIONS[0]);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (protectedUser) {
      return;
    }

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim()) {
      toast.error(t("toast.requiredFields"));
      return;
    }

    if (showDepartment && !department) {
      toast.error(t("toast.departmentRequired"));
      return;
    }

    if (showTeamLead && !teamLead) {
      toast.error(t("toast.teamLeadRequired"));
      return;
    }

    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 350));

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    updateUser(user.id, {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      fullName,
      email,
      phone,
      role,
      department: showDepartment ? department : user.department,
      teamLead: showTeamLead ? teamLead : null,
    });

    if (role !== user.role) {
      recordAudit({
        action: "user_role_assigned",
        targetType: "user",
        targetId: user.id,
        targetName: fullName,
        before: { role: user.role },
        after: { role },
      });
    }

    setIsSaving(false);
    setIsEditing(false);
    toast.success(t("toast.updated"));
  };

  return (
    <div className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">{t("title")}</h3>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
          {protectedUser ? (
            <p className="mt-1 text-xs text-muted-foreground">{t("protectedHint")}</p>
          ) : null}
        </div>
        {!isEditing ? (
          <Button
            size="sm"
            className="rounded-xl"
            disabled={protectedUser}
            onClick={() => setIsEditing(true)}
          >
            {t("editProfile")}
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={handleCancel}
              disabled={isSaving}
            >
              {tActions("cancel")}
            </Button>
            <Button size="sm" className="rounded-xl" onClick={() => void handleSave()} disabled={isSaving}>
              {isSaving ? <Spinner size="sm" className="text-primary-foreground" /> : tActions("save")}
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Field label={tFields("firstName")} value={firstName} editing={isEditing} onChange={setFirstName} />
        <Field label={tFields("lastName")} value={lastName} editing={isEditing} onChange={setLastName} />
        <Field
          label={tLabels("email")}
          value={email}
          editing={isEditing}
          onChange={setEmail}
          type="email"
        />
        <Field label={tLabels("phone")} value={phone} editing={isEditing} onChange={setPhone} type="tel" />

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">{tLabels("role")}</Label>
          {isEditing && !protectedUser ? (
            <Select value={role} onValueChange={(value) => setRole(value as Role)}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <RoleSelectItems />
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm font-medium text-foreground">{displayedRole ?? user.role}</p>
          )}
        </div>

        {showDepartment ? (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">{tFields("department")}</Label>
            {isEditing ? (
              <Select value={department} onValueChange={(value) => setDepartment(value ?? "")}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENT_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm font-medium text-foreground">{user.department}</p>
            )}
          </div>
        ) : null}

        {showTeamLead ? (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">{tLabels("teamLead")}</Label>
            {isEditing ? (
              <Select value={teamLead} onValueChange={(value) => setTeamLead(value ?? "")}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEAM_LEAD_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm font-medium text-foreground">{user.teamLead ?? tEmpty("emDash")}</p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  editing,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  editing: boolean;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {editing ? (
        <Input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="rounded-xl"
        />
      ) : (
        <p className="text-sm font-medium text-foreground">{value}</p>
      )}
    </div>
  );
}

export { UserProfileTab };
