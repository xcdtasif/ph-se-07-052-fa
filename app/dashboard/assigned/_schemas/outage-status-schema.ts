import { z } from "zod"

import { OUTAGE_CAUSES } from "@/lib/types"

export type OutageStatusField = "cause"

export type OutageStep = "IN_PROGRESS" | "RESTORED"

const cause = z.enum(OUTAGE_CAUSES, { error: "Choose the cause" })

/*
Mirrors PATCH /outages/:id/status in the backend docs/api-docs/outage.md: the cause is optional
when starting work ("" leaves it unset) and required to restore
*/
export const outageStatusSchema = (causeRequired: boolean) =>
  z.object({
    cause: causeRequired ? cause : cause.or(z.literal("")).transform((value) => value || undefined),
  })
