import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

/*
A form card while it loads: its title, a label and input per field, and the button right under
them. A connection request says its fee above the button (`fee`, two lines); the
password card has a note under it (its question, then its link on a line of its own)
*/
export function FormCardSkeleton({
  fields,
  titleWidth,
  button,
  fee = false,
  note = false,
}: {
  fields: number
  titleWidth: string
  // The submit button's label, which sizes its skeleton
  button: string
  fee?: boolean
  note?: boolean
}) {
  return (
    <Card aria-hidden="true">
      <CardHeader>
        <SkeletonText className={`${titleWidth} text-base leading-snug`} />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <SkeletonText className="w-24 leading-snug" />
            <div className="skeleton h-8 rounded-lg" />
          </div>
        ))}
        {fee && (
          <div className="flex flex-col items-center">
            <SkeletonText className="w-full text-sm" />
            <SkeletonText className="w-1/2 text-sm" />
          </div>
        )}
        <div className="flex justify-center">
          <SkeletonButton label={button} size="sm" className="text-sm" />
        </div>
        {note && (
          <div className="flex flex-col items-center">
            <SkeletonText className="w-60 text-sm" />
            <SkeletonText className="w-32 text-sm" />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
