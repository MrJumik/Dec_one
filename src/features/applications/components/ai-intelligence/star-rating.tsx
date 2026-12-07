import { StarIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  className?: string;
}

function StarRating({ rating, maxRating = 5, className }: StarRatingProps) {
  return (
    <div className={cn("inline-flex items-center gap-0.5", className)} aria-hidden>
      {Array.from({ length: maxRating }, (_, index) => {
        const filled = index < rating;
        return (
          <StarIcon
            key={index}
            className={cn(
              "size-3.5",
              filled ? "fill-warning text-warning" : "text-muted-foreground/30"
            )}
          />
        );
      })}
    </div>
  );
}

export { StarRating };
