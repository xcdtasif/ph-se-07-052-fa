import { LoadingArea } from "@/components/shared/loading-area"
import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonText } from "@/components/shared/skeleton-text"

// A label over an input, `tall` for the description's textarea
function FieldSkeleton({ label, tall = false }: { label: string; tall?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonText className={`${label} text-sm leading-snug`} />
      <div className={`skeleton rounded-lg ${tall ? "h-16" : "h-8"}`} />
    </div>
  )
}

/*
The posting form while it loads: title, description, role and zone, vacancies and fee,
the deadline, and the two buttons; `editing` adds the status. The description box may end up taller
then, as it grows with the posting's text
*/
export function PostingFormSkeleton({ editing = false }: { editing?: boolean }) {
  return (
    <LoadingArea className="bg-card flex flex-col gap-4 rounded-xl border p-4">
      <div className="flex flex-col gap-5">
        <FieldSkeleton label="w-10" />
        <FieldSkeleton label="w-24" tall />
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <FieldSkeleton label="w-10" />
          <FieldSkeleton label="w-10" />
        </div>
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <FieldSkeleton label="w-20" />
          <FieldSkeleton label="w-36" />
        </div>
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <FieldSkeleton label="w-28" />
          {editing && <FieldSkeleton label="w-12" />}
        </div>
      </div>
      <div className="flex justify-center gap-3 pt-2">
        <SkeletonButton label="Cancel" />
        <SkeletonButton label={editing ? "Save" : "Post job"} />
      </div>
    </LoadingArea>
  )
}
