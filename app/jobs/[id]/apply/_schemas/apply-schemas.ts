import { z } from "zod"

import { nameSchema, phoneSchema } from "@/lib/schemas"

// These mirror the backend rules in docs/api-docs/application.md

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Enter a valid email address" }))

// Step 1 for a visitor: the email to confirm, with the bot check's token
export const applyCodeSchema = z.object({
  email,
  turnstileToken: z.string().min(1, { error: "Wait for the bot check to finish" }),
})

// Step 2: the emailed code
export const verifyApplyCodeSchema = z.object({
  email,
  otp: z.string().regex(/^\d{6}$/, { error: "Enter the 6-digit code" }),
})

export const CV_MAX_BYTES = 2 * 1024 * 1024

/*
The backend takes one PDF of up to 2 MB, and checks its content too. Checked here as well so an
oversized or wrong file is refused before its upload takes the user's time
*/
const cvSchema = z
  .custom<File>((value) => value instanceof File && value.size > 0, {
    error: "Attach your CV as a PDF",
  })
  .refine((file) => file.type === "application/pdf", { error: "CV must be a PDF" })
  .refine((file) => file.size <= CV_MAX_BYTES, { error: "CV must be 2 MB or smaller" })

// Step 3, the details
export const applySchema = z.object({ name: nameSchema, phone: phoneSchema, cv: cvSchema })

export type ApplyCodeField = keyof z.infer<typeof applyCodeSchema>
// The confirmed email's token comes back as a value, like the email after sending a code
export type VerifyApplyCodeField = keyof z.infer<typeof verifyApplyCodeSchema> | "applicationToken"
export type ApplyField = keyof z.infer<typeof applySchema> | "applicationToken"
