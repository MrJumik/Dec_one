"use client";

import { SelectItem } from "@/components/ui/select";
import { useRoleOptions } from "@/features/users/hooks/use-role-options";

function RoleSelectItems() {
  const roleOptions = useRoleOptions();

  return (
    <>
      {roleOptions.map((role) => (
        <SelectItem key={role.value} value={role.value}>
          {role.label}
        </SelectItem>
      ))}
    </>
  );
}

export { RoleSelectItems };
