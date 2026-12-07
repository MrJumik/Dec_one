"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { User } from "@/features/auth/types/auth.types";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  user: Pick<User, "initials" | "avatarColor" | "avatarUrl" | "fullName">;
  size?: "default" | "sm" | "lg";
  className?: string;
}

function UserAvatar({ user, size = "default", className }: UserAvatarProps) {
  return (
    <Avatar size={size} className={className}>
      {user.avatarUrl ? (
        <AvatarImage src={user.avatarUrl} alt={user.fullName} />
      ) : null}
      <AvatarFallback
        className={cn(
          "text-xs font-semibold",
          user.avatarColor ?? "bg-primary/15 text-primary"
        )}
      >
        {user.initials}
      </AvatarFallback>
    </Avatar>
  );
}

export { UserAvatar };
