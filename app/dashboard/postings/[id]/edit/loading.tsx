import { FORM_COLUMN } from "@/lib/layout"

import { PostingFormSkeleton } from "../../_components/posting-form-skeleton"

export default function Loading() {
  return (
    <div className={FORM_COLUMN}>
      <PostingFormSkeleton editing />
    </div>
  )
}
