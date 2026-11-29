import { MapPin } from "lucide-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { DetailList } from "@/components/shared/detail-list"
import { JobStatusBadge } from "@/components/shared/job-status-badge"
import { Loader } from "@/components/shared/loader"
import { PageHeader } from "@/components/shared/page-header"
import { Card, CardContent } from "@/components/ui/card"
import { clip, formatDate, formatBdt } from "@/lib/format"
import { getJobPosting } from "@/lib/jobs"
import { ROLE_LABELS } from "@/lib/roles"

import { ApplyAction } from "./_components/apply-action"

export async function generateMetadata({ params }: PageProps<"/jobs/[id]">): Promise<Metadata> {
  const result = await getJobPosting((await params).id)

  if (!result.success) {
    return { title: "Job" }
  }

  const { title, role, zone, deadline, description } = result.data

  // Shares show about 160 characters, so the summary comes first and the posting's own text after
  return {
    title,
    description: `${ROLE_LABELS[role]} in ${zone.name}, apply by ${formatDate(deadline)}. ${clip(description, 160)}`,
  }
}

// A missing or malformed id is a 404 page; other failures show in place
async function JobDetails({ params }: Pick<PageProps<"/jobs/[id]">, "params">) {
  const result = await getJobPosting((await params).id)

  if (!result.success) {
    if (result.statusCode === 404 || result.statusCode === 400) {
      notFound()
    }

    return <ApiError error={result} />
  }

  const posting = result.data
  const details = [
    { label: "Role", value: ROLE_LABELS[posting.role] },
    { label: "Zone", value: posting.zone.name },
    { label: "Vacancies", value: String(posting.vacancies) },
    { label: "Apply by", value: formatDate(posting.deadline) },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            {ROLE_LABELS[posting.role]}
          </p>
          <JobStatusBadge status={posting.status} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{posting.title}</h1>
        <p className="text-muted-foreground flex items-center gap-1 text-sm">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {posting.zone.name}
        </p>
      </div>

      <aside>
        <Card>
          <CardContent className="flex flex-col gap-4">
            <p className="text-2xl">
              <span className="font-semibold">{formatBdt(posting.applicationFee)}</span>
              <span className="text-muted-foreground text-sm"> application fee</span>
            </p>
            <DetailList rows={details} />
            {/* 1rem above the line (the gap) and 1rem below, as every card's actions */}
            <div className="divider-dashed flex justify-center pt-4">
              {/* A button, a note, or the user's application: which isn't known yet */}
              <Suspense fallback={<Loader className="min-h-7" />}>
                <ApplyAction posting={posting} />
              </Suspense>
            </div>
          </CardContent>
        </Card>
      </aside>

      <section aria-labelledby="description-heading" className="flex flex-col gap-2">
        <h2 id="description-heading" className="text-lg font-semibold">
          About the job
        </h2>
        <p className="text-muted-foreground whitespace-pre-line">{posting.description}</p>
      </section>
    </div>
  )
}

export default function JobPage({ params }: PageProps<"/jobs/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-8">
      <PageHeader back={{ href: "/jobs", label: "All jobs" }} />
      <Suspense fallback={<Loader />}>
        <JobDetails params={params} />
      </Suspense>
    </div>
  )
}
