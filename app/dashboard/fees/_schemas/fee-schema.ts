import { z } from "zod"

const WHOLE_TAKA = "Enter the fee in whole taka"

// Mirrors the backend's body (docs/api-docs/service-request.md#update-service-fee); the input
// holds text, so it's read as a number here
export const feeSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, WHOLE_TAKA)
    .pipe(
      z.coerce
        .number<string>({ error: WHOLE_TAKA })
        .int(WHOLE_TAKA)
        .min(100, "The fee must be at least 100 taka")
        .max(10000, "The fee can be at most 10,000 taka"),
    ),
})

export type FeeField = keyof z.infer<typeof feeSchema>
