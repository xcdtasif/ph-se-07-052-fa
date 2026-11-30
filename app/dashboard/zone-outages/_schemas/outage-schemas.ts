import { z } from "zod"

// These mirror the backend's bodies in docs/api-docs/outage.md

// Assign or reassign: a technician of the zone
export const assignSchema = z.object({
  technicianId: z.string().min(1, { error: "Choose a technician" }),
})

// Confirm an outage over areas picked by hand, with an optional public note
export const confirmOutageSchema = z.object({
  areaIds: z.array(z.string()).min(1, { error: "Pick at least one area" }),
  note: z.string().trim().max(500, { error: "Keep the note under 500 characters" }),
})

export type AssignField = keyof z.infer<typeof assignSchema>
export type ConfirmField = keyof z.infer<typeof confirmOutageSchema>
