"use client";

import { UsersIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  DataTableHead,
  DataTableHeader,
  Table,
  TableBody,
} from "@/components/shared/data-table";
import { UserRow } from "@/features/users/components/user-row";
import { UsersPagination } from "@/features/users/components/users-pagination";
import type { ManagedUser } from "@/features/users/types/user.types";
import { cn } from "@/lib/utils";

interface UsersTableProps {
  users: ManagedUser[];
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onClearFilters?: () => void;
  onCreateUser?: () => void;
  onEdit: (user: ManagedUser) => void;
  onDeactivate: (user: ManagedUser) => void;
  onResetPassword: (user: ManagedUser) => void;
  className?: string;
}

function UsersTable({
  users,
  page,
  pageSize,
  onPageChange,
  onClearFilters,
  onCreateUser,
  onEdit,
  onDeactivate,
  onResetPassword,
  className,
}: UsersTableProps) {
  const t = useTranslations("users");
  const tTable = useTranslations("candidates.table");
  const tFilters = useTranslations("users.filters");
  const tLabels = useTranslations("common.labels");
  const tCommon = useTranslations("common");

  const totalItems = users.length;
  const start = (page - 1) * pageSize;
  const paginatedUsers = users.slice(start, start + pageSize);

  if (totalItems === 0) {
    return (
      <DataTable
        className={className}
        empty={{
          icon: UsersIcon,
          title: t("empty.title"),
          description: t("empty.description"),
          action: (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {onClearFilters ? (
                <Button variant="outline" size="sm" className="rounded-xl" onClick={onClearFilters}>
                  {tCommon("actions.clearFilters")}
                </Button>
              ) : null}
              {onCreateUser ? (
                <Button size="sm" className="rounded-xl" onClick={onCreateUser}>
                  {t("createUser")}
                </Button>
              ) : null}
            </div>
          ),
        }}
      />
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      <DataTable className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="max-h-[calc(100vh-22rem)] overflow-auto">
            <Table className="min-w-[960px]">
              <DataTableHeader className="sticky top-0 z-10 bg-card/95 shadow-sm backdrop-blur-md">
                <tr className="border-b border-border">
                  <DataTableHead className="w-12" />
                  <DataTableHead>{tTable("fullName")}</DataTableHead>
                  <DataTableHead className="hidden lg:table-cell">{tLabels("email")}</DataTableHead>
                  <DataTableHead>{tFilters("role")}</DataTableHead>
                  <DataTableHead className="hidden md:table-cell">{tFilters("department")}</DataTableHead>
                  <DataTableHead className="hidden xl:table-cell">{tFilters("teamLead")}</DataTableHead>
                  <DataTableHead>{tFilters("status")}</DataTableHead>
                  <DataTableHead className="hidden 2xl:table-cell">{tLabels("lastLogin")}</DataTableHead>
                  <DataTableHead className="min-w-[72px] text-right">{tLabels("actions")}</DataTableHead>
                </tr>
              </DataTableHeader>
              <TableBody>
                {paginatedUsers.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    onEdit={onEdit}
                    onDeactivate={onDeactivate}
                    onResetPassword={onResetPassword}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </DataTable>

      <UsersPagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={onPageChange}
      />
    </div>
  );
}

export { UsersTable };
