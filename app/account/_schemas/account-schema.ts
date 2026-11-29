import { z } from "zod"

import { nameSchema, passwordSchema, phoneSchema } from "@/lib/schemas"

// Mirrors PATCH /users/me in the backend docs/api-docs/user.md. A phone can't be removed once set
export const detailsSchema = z.object({
  name: nameSchema,
  phone: z.union([z.literal(""), phoneSchema]),
})

export type DetailsField = keyof z.infer<typeof detailsSchema>

// Mirrors PATCH /auth/change-password in the backend docs/api-docs/auth.md
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Enter your current password" }),
    newPassword: passwordSchema,
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    path: ["newPassword"],
    error: "New password must be different from the current one",
    // Only once both are otherwise fine, so an empty form shows one message per field
    when: (payload) => payload.issues.length === 0,
  })

export type ChangePasswordField = keyof z.infer<typeof changePasswordSchema>
