import { cn } from "@/lib/utils"

// An infinity sign, ∞, drawn as one stroke
const INFINITY =
  "M24.3 30C11.4 30 5 43.3 5 50s6.4 20 19.3 20c19.3 0 32.1-40 51.4-40C88.6 30 95 43.3 95 50s-6.4 20-19.3 20C56.4 70 43.6 30 24.3 30z"

/*
Content on its way whose shape isn't known until it arrives (a list's rows, a role's view, the
zones with outages), in place of a skeleton that would guess wrong and jump: a stroke that runs
round an infinity sign, stretching and shrinking as it goes, with nothing standing still. No
words, only "Loading" for screen readers. The animation is in the SVG itself. A skeleton stays
only where what's coming always has the same shape
*/
export function Loader({ className }: { className?: string }) {
  return (
    <div
      role="status"
      className={cn("text-muted-foreground flex min-h-40 items-center justify-center", className)}
    >
      <span className="sr-only">Loading</span>
      <svg
        viewBox="0 25 100 50"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth={8}
        strokeLinecap="round"
        className="h-6 w-12"
      >
        <path d={INFINITY} pathLength={100} strokeDasharray="10 90">
          <animate
            attributeName="stroke-dasharray"
            values="10 90;55 45;10 90"
            dur="1.6s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="stroke-dashoffset"
            values="0;-100"
            dur="1.6s"
            repeatCount="indefinite"
          />
        </path>
      </svg>
    </div>
  )
}
