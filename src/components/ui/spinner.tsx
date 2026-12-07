import { Loader2Icon } from "lucide-react"

import { cn } from "@/lib/utils"

interface SpinnerProps extends React.ComponentProps<"svg"> {
  size?: "sm" | "default" | "lg"
}

const sizeMap = {
  sm: "size-4",
  default: "size-5",
  lg: "size-8",
} as const

function Spinner({ className, size = "default", ...props }: SpinnerProps) {
  return (
    <Loader2Icon
      role="status"
      aria-label="Loading"
      className={cn("animate-spin text-muted-foreground", sizeMap[size], className)}
      {...props}
    />
  )
}

export { Spinner }
