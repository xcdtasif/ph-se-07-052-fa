import { z } from "zod"

import { nameSchema, passwordSchema } from "@/lib/schemas"

// These mirror the backend rules in docs/api-docs/auth.md

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Enter a valid email address" }))

// Filled in by the Turnstile widget once it has checked the visitor
const turnstileToken = z.string().min(1, { error: "Wait for the bot check to finish" })

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password" }),
  turnstileToken,
})

export const signupSchema = z.object({
  name: nameSchema,
  email,
  password: passwordSchema,
  turnstileToken,
})

export const verifyEmailSchema = z.object({
  email,
  otp: z.string().regex(/^\d{6}$/, { error: "Enter the 6-digit code" }),
})

export const forgotPasswordSchema = z.object({ email, turnstileToken })

export const resetPasswordSchema = z.object({
  email,
  otp: z.string().regex(/^\d{6}$/, { error: "Enter the 6-digit code" }),
  newPassword: passwordSchema,
})

export type ForgotPasswordField = keyof z.infer<typeof forgotPasswordSchema>
export type ResetPasswordField = keyof z.infer<typeof resetPasswordSchema>
export type LoginField = keyof z.infer<typeof loginSchema>
export type SignupField = keyof z.infer<typeof signupSchema>
export type VerifyEmailField = keyof z.infer<typeof verifyEmailSchema>
