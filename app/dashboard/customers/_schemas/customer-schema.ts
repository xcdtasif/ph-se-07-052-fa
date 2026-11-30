import { z } from "zod"

// Mirror the backend's bodies (docs/api-docs/customer.md)
export const addressSchema = z.object({
  address: z
    .string()
    .trim()
    .min(5, "Give an address of at least 5 characters")
    .max(200, "Keep the address under 200 characters"),
})

export const disconnectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Give a reason of at least 3 characters")
    .max(500, "Keep the reason under 500 characters"),
})

export type CustomerField =
  | keyof z.infer<typeof addressSchema>
  | keyof z.infer<typeof disconnectSchema>
