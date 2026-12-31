import { LoadingArea } from "@/components/shared/loading-area"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

// The heading and the first step's card, the one a visitor starts at. On a phone both sentences
// take a second line
export function ApplySkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <SkeletonText className="w-4/5 text-2xl" />
        <div className="text-sm">
          <SkeletonText className="w-11/12 sm:w-3/5" />
          <SkeletonText className="w-1/5 sm:hidden" />
        </div>
      </div>
      <Card>
        <CardHeader>
          <SkeletonText className="w-20 text-xs" />
          <SkeletonText className="w-36 text-base leading-snug" />
          <div className="text-sm">
            <SkeletonText className="w-11/12 sm:w-4/5" />
            <SkeletonText className="w-1/2 sm:hidden" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <SkeletonText className="w-12 leading-snug" />
            <div className="skeleton h-8 rounded-lg" />
          </div>
          <div className="skeleton h-8 rounded-lg" />
        </CardContent>
      </Card>
    </LoadingArea>
  )
}
