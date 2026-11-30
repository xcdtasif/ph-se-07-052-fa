import { z } from "zod"

// Mirror the backend's dismiss and confirm bodies (docs/api-docs/outage.md)
export const dismissSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Give a reason of at least 3 characters")
    .max(500, "Keep the reason under 500 characters"),
})

// The note is optional and shows on the public status page
export const confirmSchema = z.object({
  note: z.string().trim().max(500, "Keep the note under 500 characters"),
})

export type TriageField = keyof z.infer<typeof dismissSchema> | keyof z.infer<typeof confirmSchema>
