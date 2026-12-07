"use client"

import * as React from "react"
import { PhoneIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type PhoneInputProps = Omit<React.ComponentProps<typeof Input>, "type">

function PhoneInput({ className, ...props }: PhoneInputProps) {
  return (
    <div className={cn("relative w-full", className)}>
      <PhoneIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        className="pl-9"
        {...props}
      />
    </div>
  )
}

export { PhoneInput }
