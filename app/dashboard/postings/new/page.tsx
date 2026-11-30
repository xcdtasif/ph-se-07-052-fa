import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminOnly } from "@/components/shared/admin-only"
import { ApiError } from "@/components/shared/api-error"
import { getZones } from "@/lib/grid"
import { FORM_COLUMN } from "@/lib/layout"
import { cn } from "@/lib/utils"

import { PostingForm } from "../_components/posting-form"
import { PostingFormSkeleton } from "../_components/posting-form-skeleton"

export const metadata: Metadata = {
  title: "Add job posting",
}

async function NewPosting() {
  const zones = await getZones()

  return zones.success ? <PostingForm zones={zones.data} /> : <ApiError error={zones} />
}

// Posts a Technician or Zone Manager job in a zone. Admins only
export default function NewPostingPage() {
  return (
    <section className={cn(FORM_COLUMN, "flex flex-col gap-6")}>
      <Suspense fallback={<PostingFormSkeleton />}>
        <AdminOnly>
          <NewPosting />
        </AdminOnly>
      </Suspense>
    </section>
  )
}
