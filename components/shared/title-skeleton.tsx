import { SkeletonText } from "./skeleton-text"

// A detail page's opening while it loads: the small label and status, the title, and a line under it,
// sized by `line` like the text it stands in for
export function TitleSkeleton({ line = "w-28 text-sm" }: { line?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <SkeletonText className="w-24 text-xs" />
        <span className="skeleton h-5 w-16 rounded-full" />
      </div>
      <SkeletonText className="w-3/5 text-2xl" />
      <SkeletonText className={line} />
    </div>
  )
}
