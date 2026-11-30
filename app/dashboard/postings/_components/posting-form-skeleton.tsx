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
A new posting's form while the zones load: title, description, role and zone, vacancies and fee,
the deadline, and the two buttons. Editing shows the Loader instead: the description box grows
with the posting's text, so that form's height isn't known
*/
export function PostingFormSkeleton() {
  return (
    <div className="bg-card flex flex-col gap-4 rounded-xl border p-4" aria-hidden="true">
      <div className="flex flex-col gap-5">
        <FieldSkeleton label="w-10" />
        <FieldSkeleton label="w-24" tall />
        <div className="grid gap-6 sm:grid-cols-2">
          <FieldSkeleton label="w-10" />
          <FieldSkeleton label="w-10" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <FieldSkeleton label="w-20" />
          <FieldSkeleton label="w-36" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <FieldSkeleton label="w-28" />
        </div>
      </div>
      <div className="flex justify-center gap-3 pt-2">
        <SkeletonButton label="Cancel" />
        <SkeletonButton label="Post job" />
      </div>
    </div>
  )
}
