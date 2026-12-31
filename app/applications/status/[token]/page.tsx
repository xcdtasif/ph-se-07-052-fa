import { MapPin } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense, type ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ApplicationStatusBadge } from "@/components/shared/application-status-badge"
import { DetailList, DetailListSkeleton } from "@/components/shared/detail-list"
import { LoadingArea } from "@/components/shared/loading-area"
import { PageHeader } from "@/components/shared/page-header"
import { PayApplicationButton } from "@/components/shared/pay-application-button"
import { PaymentPoller } from "@/components/shared/payment-poller"
import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { TitleSkeleton } from "@/components/shared/title-skeleton"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { apiFetch } from "@/lib/api"
import { getClientIp } from "@/lib/client-ip"
import { formatBdt, formatDateTime } from "@/lib/format"
import { ROLE_LABELS } from "@/lib/roles"
import type { Application } from "@/lib/types"

// The link is a secret, so search engines are told to leave it out
export const metadata: Metadata = {
  title: "Your application",
  robots: { index: false, follow: false },
}

const smallButton = (variant: "default" | "outline" = "default") =>
  buttonVariants({ variant, size: "sm", className: "text-sm" })

// What happens next, by status; HIRED also says how to log in
// What comes next, short enough for one line; the badge above already says where it stands
const NEXT_STEP: Record<Application["status"], string> = {
  PAYMENT_PENDING: "Pay the fee to submit it.",
  SUBMITTED: "We'll email you once it's reviewed.",
  SHORTLISTED: "We'll email you with the decision.",
  HIRED: "Log in with this email to start work.",
  REJECTED: "Thank you for applying.",
}

const Note = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground text-center text-sm">{children}</p>
)

const KeepLinkNote = () => (
  <Note>
    Keep this link: it&apos;s how you follow this application. Every email about it has it too.
  </Note>
)

/*
Whoever holds the link sees the application, logged in or not: the job, where it stands, the
applicant's details and CV, and the fee while it's unpaid. After paying, Stripe returns here with
?paid=1; only the webhook submits the application, so the page checks again until it has
*/
async function ApplicationStatus({
  params,
  searchParams,
}: Pick<PageProps<"/applications/status/[token]">, "params" | "searchParams">) {
  const [{ token }, { paid }] = await Promise.all([params, searchParams])
  const result = await apiFetch<Application>(`/applications/status/${encodeURIComponent(token)}`, {
    clientIp: await getClientIp(),
  })

  if (!result.success) {
    // A shortened or mistyped link
    if (result.statusCode === 404 || result.statusCode === 400) {
      notFound()
    }

    return <ApiError error={result} />
  }

  const application = result.data
  const { jobPosting } = application
  const unpaid = application.status === "PAYMENT_PENDING"
  const confirming = unpaid && paid === "1"
  const details = [
    { label: "Name", value: application.name },
    { label: "Email", value: application.email },
    { label: "Phone", value: application.phone },
    { label: "Applied", value: formatDateTime(application.createdAt) },
    { label: "Fee", value: formatBdt(jobPosting.applicationFee) },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            {ROLE_LABELS[jobPosting.role]}
          </p>
          <ApplicationStatusBadge status={application.status} />
        </div>
        <h2 className="text-2xl font-semibold tracking-tight">
          <Link href={`/jobs/${jobPosting.id}`} className="hover:underline">
            {jobPosting.title}
          </Link>
        </h2>
        <p className="text-muted-foreground flex items-center gap-1 text-sm">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {jobPosting.zone.name}
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <DetailList rows={details} />
          {/*
          What's next, then the buttons, each under its own dashed line (1rem above and below), so
          the words don't crowd the buttons. Back from Stripe, the poller says it's checking until
          the webhook lands
          */}
          <div className="divider-dashed pt-4">
            {confirming ? <PaymentPoller /> : <Note>{NEXT_STEP[application.status]}</Note>}
          </div>
          <div className="divider-dashed flex justify-center pt-4">
            <div className="flex gap-3">
              <a
                href={application.cvUrl}
                target="_blank"
                rel="noreferrer"
                className={smallButton("outline")}
              >
                View CV
              </a>
              {unpaid && !confirming && (
                <PayApplicationButton
                  statusToken={application.statusToken}
                  fee={jobPosting.applicationFee}
                />
              )}
              {application.status === "HIRED" && (
                <Link
                  href={`/login?redirectTo=${encodeURIComponent("/dashboard")}`}
                  className={smallButton()}
                >
                  Log in
                </Link>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <KeepLinkNote />
    </div>
  )
}

function ApplicationSkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <TitleSkeleton />
      <Card>
        <CardContent className="flex flex-col gap-4">
          <DetailListSkeleton count={5} />
          <div className="divider-dashed flex justify-center pt-4">
            <SkeletonText className="w-56 text-sm" />
          </div>
          <div className="divider-dashed flex justify-center pt-4">
            <SkeletonButton label="View CV" size="sm" className="text-sm" />
          </div>
        </CardContent>
      </Card>
      <KeepLinkNote />
    </LoadingArea>
  )
}

export default function ApplicationStatusPage({
  params,
  searchParams,
}: PageProps<"/applications/status/[token]">) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-8">
      <PageHeader title="Your application" />
      <Suspense fallback={<ApplicationSkeleton />}>
        <ApplicationStatus params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
