import Link from "next/link"
import { redirect } from "next/navigation"
import type { ReactNode } from "react"

import { PayApplicationButton } from "@/components/shared/pay-application-button"
import { buttonVariants } from "@/components/ui/button"
import { applicationStatusHref } from "@/lib/applications"
import { authFetch, getCurrentUser } from "@/lib/auth-fetch"
import type { Application, JobPosting } from "@/lib/types"

const smallButton = (variant: "default" | "outline" = "default") =>
  buttonVariants({ variant, size: "sm", className: "text-sm" })

// In place of the button, at its height
const Note = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground flex min-h-7 items-center text-center text-sm">{children}</p>
)

const applyLink = (posting: JobPosting) => (
  <Link href={`/jobs/${posting.id}/apply`} className={smallButton()}>
    Apply
  </Link>
)

// The application's status as a sentence, in place of a one-row table
const STATUS_SENTENCES: Record<Application["status"], string> = {
  PAYMENT_PENDING: "Your application is waiting for the fee.",
  SUBMITTED: "Your application is submitted.",
  SHORTLISTED: "Your application is shortlisted.",
  HIRED: "You're hired.",
  REJECTED: "Your application wasn't selected.",
}

/*
The user's application: its status, and that the posting closed if the fee came too late, then,
below a dashed line, its status page and, while it's unpaid, the fee
*/
function YourApplication({
  application,
  posting,
}: {
  application: Application
  posting: JobPosting
}) {
  const unpaid = application.status === "PAYMENT_PENDING"

  return (
    <div className="flex w-full flex-col gap-4">
      <p className="text-muted-foreground text-center text-sm text-pretty">
        {STATUS_SENTENCES[application.status]}
        {unpaid && posting.status === "CLOSED" && " The posting closed before it was paid."}
      </p>
      {/* Under its own dashed line: 1rem above (the gap) and below */}
      <div className="divider-dashed flex justify-center pt-4">
        <div className="flex gap-3">
          <Link
            href={applicationStatusHref(application.statusToken)}
            className={smallButton("outline")}
          >
            View application
          </Link>
          {unpaid && posting.status === "OPEN" && (
            <PayApplicationButton
              statusToken={application.statusToken}
              fee={posting.applicationFee}
            />
          )}
        </div>
      </div>
    </div>
  )
}

/*
What the visitor can do on this posting: apply (logged in or not), pay, or follow their
application. Employees can't apply, so they go to their dashboard. Reads the session cookie, so
it sits inside <Suspense>
*/
export async function ApplyAction({ posting }: { posting: JobPosting }) {
  const me = await getCurrentUser()

  if (!me.success) {
    // Logged out (or the session ended): anyone can apply after confirming their email
    if (me.statusCode === 401) {
      return posting.status === "OPEN" ? applyLink(posting) : <Note>Applications are closed</Note>
    }

    return <Note>{me.message}</Note>
  }

  if (me.data.employee) {
    redirect("/dashboard")
  }

  const result = await authFetch<Application[]>(
    `/applications/me?jobPostingId=${encodeURIComponent(posting.id)}&limit=1`,
  )

  if (!result.success) {
    return <Note>{result.message}</Note>
  }

  const application = result.data[0]

  if (application) {
    return <YourApplication application={application} posting={posting} />
  }

  return posting.status === "CLOSED" ? <Note>Applications are closed</Note> : applyLink(posting)
}
