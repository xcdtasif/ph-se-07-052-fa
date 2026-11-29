import type { Metadata } from "next"
import { Suspense } from "react"

import { AuthLink } from "@/components/shared/auth-link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

import { ResetPasswordFlow } from "../_components/reset-password-flow"

export const metadata: Metadata = {
  title: "Reset password",
}

// `?email=` fills in the email, e.g. from the account page; reading it waits for the request
async function Flow({ searchParams }: Pick<PageProps<"/forgot-password">, "searchParams">) {
  const { email } = await searchParams

  return <ResetPasswordFlow email={typeof email === "string" ? email : undefined} />
}

// Open to everyone: a logged-in Google user comes here to set their first password
export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>Reset password</h1>
        </CardTitle>
        <CardDescription>
          Remembered it?{" "}
          <AuthLink href="/login" className="text-foreground link-underline">
            Log in
          </AuthLink>
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* The same form, without the email the URL may fill in */}
        <Suspense fallback={<ResetPasswordFlow />}>
          <Flow searchParams={searchParams} />
        </Suspense>
      </CardContent>
    </Card>
  )
}
