import { z } from "zod"

// Mirror the backend's approve and reject bodies (docs/api-docs/service-request.md)

export const approveSchema = z.object({
  meterNumber: z
    .string()
    .trim()
    .regex(/^\d{12}$/, "Enter the meter's 12 digits"),
})

export const rejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Give a reason of at least 3 characters")
    .max(500, "Keep the reason under 500 characters"),
})

export type ReviewField = "meterNumber" | "reason"
