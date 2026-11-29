"use client"

import Link from "next/link"
import { useEffect } from "react"

import { Button, buttonVariants } from "@/components/ui/button"

import { ERROR_ACTION_PROPS, ErrorFrame } from "./error-frame"

type RouteErrorProps = {
  error: unknown
  retry: () => void
  message: string
  // Somewhere that still works, e.g. the dashboard's home
  back?: { href: string; label: string }
  // h2 under a page heading that still shows, e.g. the dashboard's
  heading?: "h1" | "h2"
}

/*
What an error.tsx shows when a page throws. Errors the API reports show in place (ApiError), so
this is for the unexpected. A server error's message is hidden from the browser; its digest
matches the server's log, so it's shown for a bug report. Framed like ApiError and the empty states
*/
export function RouteError({ error, retry, message, back, heading = "h1" }: RouteErrorProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null

  return (
    <section className="flex flex-1 flex-col justify-center">
      <ErrorFrame title="Something went wrong" heading={heading}>
        <p className="max-w-md">{message}</p>
        <div className="flex gap-3">
          <Button onClick={() => retry()} {...ERROR_ACTION_PROPS}>
            Try again
          </Button>
          {back && (
            <Link href={back.href} className={buttonVariants(ERROR_ACTION_PROPS)}>
              {back.label}
            </Link>
          )}
        </div>
        {digest && <p className="text-xs">Reference: {digest}</p>}
      </ErrorFrame>
    </section>
  )
}
