import { z } from "zod"

// Field rules shared by more than one form. They mirror the backend's rules

export const nameSchema = z
  .string()
  .trim()
  .min(2, { error: "Name must be at least 2 characters" })
  .max(100, { error: "Name must be at most 100 characters" })

// bcrypt reads only the first 72 bytes, so the backend refuses longer passwords
export const passwordSchema = z
  .string()
  .min(8, { error: "Password must be at least 8 characters" })
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    error: "Password is too long",
  })

// A Bangladeshi mobile number; spaces, dashes and a +88 prefix are dropped, as the backend does
export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, ""))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, { error: "Use a number like 01712345678" }))
