import { cn } from "@/lib/utils";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  inverted?: boolean;
}

const SIZE_CLASS = {
  sm: "size-10 text-sm",
  md: "size-11 text-[1.15rem]",
  lg: "size-14 text-2xl",
} as const;

function BrandMark({ size = "md", className, inverted = false }: BrandMarkProps) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border",
        "shadow-sm ring-1",
        inverted
          ? "border-white/15 bg-gradient-to-br from-white/[0.12] via-white/[0.04] to-[#FF5A1F]/20 ring-white/[0.06]"
          : "border-border/70 bg-gradient-to-br from-foreground/[0.1] via-foreground/[0.04] to-primary/15 ring-white/[0.04]",
        SIZE_CLASS[size],
        className
      )}
      aria-hidden
    >
      <span
        className={cn(
          "relative font-bold leading-none tracking-[-0.08em]",
          inverted ? "text-white" : "text-foreground"
        )}
      >
        D1
      </span>
    </div>
  );
}

export { BrandMark };
