import type { ReactNode } from "react"

/*
Wraps a skeleton: screen readers hear "Loading" and nothing of the shapes inside, which can't be
focused or clicked either (`inert`). `className` lays the shapes out
*/
export function LoadingArea({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      <div inert className={className}>
        {children}
      </div>
    </div>
  )
}
