"use client"

import { Search, X } from "lucide-react"
import { useRef, type ComponentProps } from "react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type SearchInputProps = Omit<ComponentProps<typeof Input>, "type" | "ref" | "value"> & {
  value: string
  // The clear button was pressed; the field keeps focus
  onClear: () => void
}

/*
A white search field with a clear button once there's text. It replaces the browser's own (hidden
in globals.css), which is blue in Chrome and missing in Firefox
*/
export function SearchInput({ value, onClear, className, ...props }: SearchInputProps) {
  const ref = useRef<HTMLInputElement>(null)

  return (
    <div className="relative w-full">
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
        aria-hidden="true"
      />
      <Input
        {...props}
        ref={ref}
        type="search"
        value={value}
        className={cn("bg-card px-8", className)}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onClear()
            ref.current?.focus()
          }}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute inset-y-0 right-0 flex w-8 cursor-pointer items-center justify-center rounded-lg outline-none focus-visible:ring-3"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
