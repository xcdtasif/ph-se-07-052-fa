import type { Metadata } from "next"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { DetailList, DetailListSkeleton } from "@/components/shared/detail-list"
import { FormCardSkeleton } from "@/components/shared/form-card-skeleton"
import { PageHeader } from "@/components/shared/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getCurrentUser } from "@/lib/auth-fetch"
import { FORM_COLUMN } from "@/lib/layout"
import { ROLE_LABELS } from "@/lib/roles"
import type { User } from "@/lib/types"
import { cn } from "@/lib/utils"

import { DetailsForm } from "./_components/details-form"
import { PasswordForm } from "./_components/password-form"

export const metadata: Metadata = {
  title: "Account",
}

// A user can hold a connection and one job at once, or neither yet
const rolesOf = ({ employee, customer }: User) =>
  [employee && ROLE_LABELS[employee.role], customer && "Customer"].filter((role): role is string =>
    Boolean(role),
  )

/*
The login's own details: who they are and how to reach them, and the password. The connection
lives on its own page, /dashboard/connection
*/
async function AccountDetails() {
  const result = await getCurrentUser()

  // The proxy lets the page through on an unverified token; the backend has the final say
  if (!result.success) {
    return <ApiError error={result} />
  }

  const user = result.data
  const roles = rolesOf(user)
  // The same rows for every user, so the page matches its skeleton whatever the roles
  const details = [
    { label: "Name", value: user.name },
    { label: "Email", value: user.email },
    { label: "Phone", value: user.phone ?? "N/A" },
    // "Roles" only when there are two
    { label: roles.length > 1 ? "Roles" : "Role", value: roles.join(", ") || "None" },
  ]

  return (
    <>
      <DetailList rows={details} />

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Edit details</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DetailsForm name={user.name} phone={user.phone} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Password</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PasswordForm email={user.email} />
        </CardContent>
      </Card>
    </>
  )
}

function AccountDetailsSkeleton() {
  return (
    <>
      <DetailListSkeleton count={4} />
      <FormCardSkeleton fields={2} titleWidth="w-24" button="Save changes" />
      <FormCardSkeleton fields={2} titleWidth="w-20" button="Change password" note />
    </>
  )
}

export default function AccountPage() {
  return (
    <section className={cn(FORM_COLUMN, "flex flex-col gap-6")}>
      <PageHeader title="Account" />
      <Suspense fallback={<AccountDetailsSkeleton />}>
        <AccountDetails />
      </Suspense>
    </section>
  )
}
