"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserActivityTab } from "@/features/users/components/detail/user-activity-tab";
import { UserDetailHeader } from "@/features/users/components/detail/user-detail-header";
import { UserPermissionsTab } from "@/features/users/components/detail/user-permissions-tab";
import { UserProfileTab } from "@/features/users/components/detail/user-profile-tab";
import { UserSecurityTab } from "@/features/users/components/detail/user-security-tab";
import { UsersManagementGuard } from "@/features/users/guards/users-management-guard";
import { useUsersStore } from "@/features/users/stores/users.store";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";

interface UserDetailPageProps {
  userId: string;
}

function UserDetailPage({ userId }: UserDetailPageProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("users.detail");
  const user = useUsersStore((state) => state.users.find((entry) => entry.id === userId));

  useEffect(() => {
    if (!user) {
      router.replace(ROUTES.USERS);
    }
  }, [router, user]);

  if (!user) {
    return null;
  }

  return (
    <UsersManagementGuard>
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <UserDetailHeader user={user} />

      <Tabs defaultValue="profile" className="gap-6">
        <TabsList className="h-10 w-full justify-start overflow-x-auto bg-muted/60 p-1 sm:w-auto">
          <TabsTrigger value="profile" className="rounded-md px-4">
            {t("tabs.profile")}
          </TabsTrigger>
          <TabsTrigger value="permissions" className="rounded-md px-4">
            {t("tabs.permissions")}
          </TabsTrigger>
          <TabsTrigger value="security" className="rounded-md px-4">
            {t("tabs.security")}
          </TabsTrigger>
          <TabsTrigger value="activity" className="rounded-md px-4">
            {t("tabs.activity")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <UserProfileTab user={user} />
        </TabsContent>
        <TabsContent value="permissions">
          <UserPermissionsTab user={user} />
        </TabsContent>
        <TabsContent value="security">
          <UserSecurityTab user={user} />
        </TabsContent>
        <TabsContent value="activity">
          <UserActivityTab user={user} />
        </TabsContent>
      </Tabs>
    </motion.div>
    </UsersManagementGuard>
  );
}

export { UserDetailPage };
