import { LoadingArea } from "@/components/shared/loading-area"
import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { FORM_COLUMN } from "@/lib/layout"
import { cn } from "@/lib/utils"

// A row's icons, spaced as RowActions does; they set the row's height
const Icons = ({ count }: { count: number }) => (
  <div className="-mx-1 flex gap-3">
    {Array.from({ length: count }, (_, icon) => (
      <span key={icon} className="flex size-6 items-center justify-center">
        <span className="skeleton size-4 rounded-sm" />
      </span>
    ))}
  </div>
)

// The counts and Add zone, then a few zones, each with two feeders and their areas
export default function Loading() {
  return (
    <LoadingArea className={cn(FORM_COLUMN, "flex flex-col gap-6")}>
      <div className="flex items-center justify-between gap-4">
        <SkeletonText className="w-52" />
        <SkeletonButton label="Add zone" size="sm" />
      </div>
      {[0, 1, 2].map((zone) => (
        <div key={zone} className="bg-card overflow-hidden rounded-xl border">
          <div className="bg-muted flex items-center justify-between px-4 py-3">
            <SkeletonText className="w-32" />
            <Icons count={3} />
          </div>
          {[0, 1].map((feeder) => (
            <div key={feeder} className="border-t">
              <div className="flex items-center justify-between px-4 py-3">
                <SkeletonText className="w-40 text-sm" />
                <Icons count={3} />
              </div>
              <div className="pb-2">
                {[0, 1].map((area) => (
                  <div key={area} className="flex items-center justify-between px-4 py-1.5">
                    <SkeletonText className="w-36 text-sm" />
                    <Icons count={2} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </LoadingArea>
  )
}
