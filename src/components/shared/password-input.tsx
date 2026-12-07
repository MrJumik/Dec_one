"use client"

import * as React from "react"
import { EyeIcon, EyeOffIcon, LockIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import { IconButton } from "@/components/ui/icon-button"
import { cn } from "@/lib/utils"

type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type"> & {
  iconClassName?: string
  toggleClassName?: string
  inputClassName?: string
}

function PasswordInput({
  className,
  inputClassName,
  iconClassName,
  toggleClassName,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false)

  return (
    <div className={cn("relative w-full", className)}>
      <LockIcon
        className={cn(
          "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground",
          iconClassName
        )}
      />
      <Input
        type={visible ? "text" : "password"}
        className={cn("pr-12", inputClassName)}
        {...props}
      />
      <IconButton
        type="button"
        variant="ghost"
        size="sm"
        aria-label={visible ? "Hide password" : "Show password"}
        className={cn("absolute top-1/2 right-1 -translate-y-1/2", toggleClassName)}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
      </IconButton>
    </div>
  )
}

export { PasswordInput }
