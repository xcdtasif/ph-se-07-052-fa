"use client"

import { useRouter } from "next/navigation"

import { withBotCheckReset } from "@/components/shared/bot-check"
import { Button } from "@/components/ui/button"
import { useServerSubmit } from "@/hooks/use-server-submit"

import { demoLoginAction } from "../_actions/auth-actions"
import { TextSeparator } from "./text-separator"

const ACCOUNTS = [
  { value: "customer", label: "Customer" },
  { value: "technician", label: "Technician" },
  { value: "zoneManager", label: "Zone Manager" },
  { value: "admin", label: "Admin" },
]

type DemoLoginProps = {
  // The login form's bot check, whose token these buttons send too
  botCheck: { token: string; reset: () => void }
}

/*
Logs in as a sample user in one click (each role's 01 account, named without the number); the clicked button names the account. It always
opens the dashboard rather than `?redirectTo=`, to show what that role can do
*/
export function DemoLogin({ botCheck }: DemoLoginProps) {
  const router = useRouter()
  const server = useServerSubmit(withBotCheckReset(demoLoginAction, botCheck.reset), () =>
    router.push("/dashboard"),
  )

  return (
    <div className="flex flex-col gap-4">
      <TextSeparator>Or try a demo account</TextSeparator>
      <div className="grid grid-cols-2 gap-3">
        {ACCOUNTS.map(({ value, label }) => (
          <Button
            key={value}
            type="button"
            variant="outline"
            disabled={server.pending || !botCheck.token}
            onClick={() => void server.submit({ account: value, turnstileToken: botCheck.token })}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  )
}
