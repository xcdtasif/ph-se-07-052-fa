import type { VariantProps } from "class-variance-authority"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/*
A button that's still loading: the real button's size and padding with its label drawn in
transparent text, so it's exactly as wide as the button that replaces it. Ghost, the variant
with no background, so the skeleton's own shows in both themes (a variant's background wins over it)
*/
export function SkeletonButton({
  label,
  size,
  className,
}: {
  label: string
  size?: VariantProps<typeof buttonVariants>["size"]
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        buttonVariants({ variant: "ghost", size }),
        "skeleton shrink-0 border-transparent text-transparent shadow-none",
        className,
      )}
    >
      {label}
    </span>
  )
}
