import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminOnly } from "@/components/shared/admin-only"
import { ApiError } from "@/components/shared/api-error"
import { Loader } from "@/components/shared/loader"
import { authFetch } from "@/lib/auth-fetch"
import { getZones } from "@/lib/grid"
import { FORM_COLUMN } from "@/lib/layout"
import type { JobPosting } from "@/lib/types"
import { cn } from "@/lib/utils"

import { PostingForm } from "../../_components/posting-form"

export const metadata: Metadata = {
  title: "Edit job posting",
}

// Uncached, so the form starts from the posting as it is now
async function EditPosting({ params }: Pick<PageProps<"/dashboard/postings/[id]/edit">, "params">) {
  const { id } = await params
  const [posting, zones] = await Promise.all([
    authFetch<JobPosting>(`/job-postings/${encodeURIComponent(id)}`),
    getZones(),
  ])

  if (!posting.success) {
    return <ApiError error={posting} />
  }

  if (!zones.success) {
    return <ApiError error={zones} />
  }

  return <PostingForm zones={zones.data} posting={posting.data} />
}

// Edits a posting; its role and zone stay. Admins only
export default function EditPostingPage({ params }: PageProps<"/dashboard/postings/[id]/edit">) {
  return (
    <section className={cn(FORM_COLUMN, "flex flex-col gap-6")}>
      <Suspense fallback={<Loader />}>
        <AdminOnly>
          <EditPosting params={params} />
        </AdminOnly>
      </Suspense>
    </section>
  )
}
