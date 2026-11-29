import type { NextRequest } from "next/server"

import type { FormState } from "@/lib/form"

import { submitApplication } from "../_lib/submit-application"
import { CV_MAX_BYTES, type ApplyField } from "../_schemas/apply-schemas"

// The CV plus the form's few text fields and the multipart boundaries
const MAX_BODY_BYTES = CV_MAX_BYTES + 64 * 1024

const fail = (status: number, state: Omit<FormState<ApplyField>, "success">) =>
  Response.json({ success: false, ...state } satisfies FormState<ApplyField>, { status })

/*
Same-site posts only, as Next checks for server actions: another site's page can't submit an
application with the visitor's session
*/
const fromThisSite = (request: NextRequest) => {
  const origin = request.headers.get("origin")
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")

  try {
    return origin !== null && host !== null && new URL(origin).host === host
  } catch {
    return false
  }
}

/*
Step 3 of applying, posted by the form with XMLHttpRequest instead of a server action, since only
it reports the upload's progress. Answers with the form's state as JSON; on success the form goes
to its `redirectTo`
*/
export async function POST(request: NextRequest, ctx: RouteContext<"/jobs/[id]/apply/submit">) {
  if (!fromThisSite(request)) {
    return fail(403, { message: "Apply from the GridLine site" })
  }

  // Refused before reading it, so an oversized upload isn't taken in
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return fail(413, {
      message: "Please fix the highlighted fields",
      fieldErrors: { cv: ["CV must be 2 MB or smaller"] },
    })
  }

  let formData: FormData

  try {
    formData = await request.formData()
  } catch {
    return fail(400, { message: "Couldn't read the form; try again" })
  }

  const state = await submitApplication((await ctx.params).id, formData)

  return Response.json(state, { status: state.success ? 200 : 400 })
}
