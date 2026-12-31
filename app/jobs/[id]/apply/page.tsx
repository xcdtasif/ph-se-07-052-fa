import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { PageHeader } from "@/components/shared/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { applicationStatusHref } from "@/lib/applications"
import { authFetch, getCurrentUser } from "@/lib/auth-fetch"
import { formatBdt } from "@/lib/format"
import { getJobPosting } from "@/lib/jobs"
import type { Application } from "@/lib/types"

import { ApplyFlow } from "./_components/apply-flow"
import { ApplySkeleton } from "./_components/apply-skeleton"

export async function generateMetadata({
  params,
}: PageProps<"/jobs/[id]/apply">): Promise<Metadata> {
  const result = await getJobPosting((await params).id)

  return { title: result.success ? `Apply: ${result.data.title}` : "Apply" }
}

/*
Who is applying decides where the form starts: a visitor confirms their email first, a logged-in
user goes straight to the details. Employees go to their dashboard, and someone who already
applied to their application's status page
*/
async function ApplyContent({ params }: Pick<PageProps<"/jobs/[id]/apply">, "params">) {
  const { id } = await params
  const [posting, me] = await Promise.all([getJobPosting(id), getCurrentUser()])

  if (!posting.success) {
    if (posting.statusCode === 404 || posting.statusCode === 400) {
      notFound()
    }

    return <ApiError error={posting} />
  }

  // 401 is a visitor; anything else is a failure to show
  if (!me.success && me.statusCode !== 401) {
    return <ApiError error={me} />
  }

  const account = me.success ? me.data : null

  if (account?.employee) {
    redirect("/dashboard")
  }

  if (account) {
    const mine = await authFetch<Application[]>(
      `/applications/me?jobPostingId=${encodeURIComponent(id)}&limit=1`,
    )

    if (mine.success && mine.data[0]) {
      redirect(applicationStatusHref(mine.data[0].statusToken))
    }
  }

  const { title, applicationFee, status } = posting.data

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Apply for {title}</h1>
        <p className="text-muted-foreground text-sm">
          {formatBdt(applicationFee)} application fee, paid on Stripe once you&apos;ve applied
        </p>
      </div>
      {status === "OPEN" ? (
        <ApplyFlow
          posting={{ id, applicationFee }}
          account={account && { name: account.name, email: account.email, phone: account.phone }}
        />
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 text-center text-sm">
            <p className="text-muted-foreground">Applications for this job are closed.</p>
            <Link href="/jobs" className={buttonVariants({ size: "sm", className: "text-sm" })}>
              Browse jobs
            </Link>
          </CardContent>
        </Card>
      )}
    </>
  )
}

export default function ApplyPage({ params }: PageProps<"/jobs/[id]/apply">) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <Suspense fallback={<div className="h-8" />}>
        <BackToJob params={params} />
      </Suspense>
      <div className="flex flex-col gap-6">
        <Suspense fallback={<ApplySkeleton />}>
          <ApplyContent params={params} />
        </Suspense>
      </div>
    </div>
  )
}

async function BackToJob({ params }: Pick<PageProps<"/jobs/[id]/apply">, "params">) {
  const { id } = await params

  return <PageHeader back={{ href: `/jobs/${id}`, label: "Back to the job" }} />
}
