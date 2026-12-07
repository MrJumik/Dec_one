import { Button, type buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { VariantProps } from "class-variance-authority"

interface IconButtonProps
  extends Omit<React.ComponentProps<typeof Button>, "size">,
    VariantProps<typeof buttonVariants> {
  "aria-label": string
  size?: "default" | "sm" | "lg"
}

function IconButton({
  className,
  variant = "ghost",
  size = "default",
  children,
  ...props
}: IconButtonProps) {
  const iconSize =
    size === "sm" ? "icon-sm" : size === "lg" ? "icon-lg" : "icon"

  return (
    <Button
      variant={variant}
      size={iconSize}
      className={cn("shrink-0", className)}
      {...props}
    >
      {children}
    </Button>
  )
}

export { IconButton }
