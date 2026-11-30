import { z } from "zod"

// Mirrors POST /outage-reports in the backend docs/api-docs/outage.md: a note is required
export const reportSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, { error: "Describe what happened" })
    .max(500, { error: "Keep it to 500 characters" }),
})

export type ReportField = keyof z.infer<typeof reportSchema>
