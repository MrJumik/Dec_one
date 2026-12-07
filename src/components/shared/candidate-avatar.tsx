"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getSafeAvatarDataUrl, getSafeAvatarUrl } from "@/lib/urls/avatar-url";
import { cn } from "@/lib/utils";

interface CandidateAvatarProps {
  initials: string;
  /** Locally stored photo, preferred because source CDN links can expire. */
  avatarDataUrl?: string | null;
  avatarUrl?: string | null;
  avatarColor?: string;
  className?: string;
  fallbackClassName?: string;
  alt?: string;
}

/**
 * Candidate avatar with a safe photo source. Profiles created manually or by
 * the utility often have no photo; they use the D1 mark instead of initials.
 */
export function CandidateAvatar({
  initials,
  avatarDataUrl,
  avatarUrl,
  avatarColor,
  className,
  fallbackClassName,
  alt = "",
}: CandidateAvatarProps) {
  const imageSrc = getSafeAvatarDataUrl(avatarDataUrl) ?? getSafeAvatarUrl(avatarUrl);
  const usesDefaultFallback = !imageSrc;

  return (
    <Avatar className={cn(className, usesDefaultFallback && "rounded-full")}>
      {imageSrc && (
        <AvatarImage src={imageSrc} alt={alt} referrerPolicy="no-referrer" />
      )}
      <AvatarFallback
        className={cn(
          fallbackClassName,
          usesDefaultFallback
            ? "rounded-full bg-black text-white dark:ring-2 dark:ring-orange-500"
            : avatarColor
        )}
      >
        {usesDefaultFallback ? "D1" : initials}
      </AvatarFallback>
    </Avatar>
  );
}
