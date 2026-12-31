import { DetailListSkeleton } from "@/components/shared/detail-list"
import { LoadingArea } from "@/components/shared/loading-area"
import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { TitleSkeleton } from "@/components/shared/title-skeleton"
import { Card, CardContent } from "@/components/ui/card"

// A job while it loads: the title, the facts over the Apply button, and the description
export function JobSkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <TitleSkeleton />
      <Card>
        <CardContent className="flex flex-col gap-4">
          <DetailListSkeleton count={5} />
          <div className="divider-dashed flex justify-center pt-4">
            <SkeletonButton label="Apply" size="sm" className="text-sm" />
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-col gap-2">
        <SkeletonText className="w-32 text-lg" />
        <div>
          <SkeletonText className="w-full" />
          <SkeletonText className="w-4/5" />
        </div>
      </div>
    </LoadingArea>
  )
}
