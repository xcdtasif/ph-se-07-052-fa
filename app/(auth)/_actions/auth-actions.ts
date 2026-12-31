"use server"

import { redirect } from "next/navigation"

import { env } from "@/config/env"
import { apiFetch } from "@/lib/api"
import { clearAuthCookies, setAuthCookies } from "@/lib/auth-cookies"
import { authFetch } from "@/lib/auth-fetch"
import { getClientIp } from "@/lib/client-ip"
import { setConnectionHint } from "@/lib/connection-cookie"
import { resetDashboardView } from "@/lib/dashboard-view"
import { formText, invalid, toFormError, type FormState } from "@/lib/form"
import type { AuthResponse } from "@/lib/types"

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailSchema,
  type ForgotPasswordField,
  type LoginField,
  type ResetPasswordField,
  type SignupField,
  type VerifyEmailField,
} from "../_schemas/auth-schemas"

// Calls a backend endpoint that returns a session and stores its tokens as cookies
const startSession = async <Field extends string>(
  path: string,
  body: unknown,
  values?: FormState<Field>["values"],
): Promise<FormState<Field>> => {
  const result = await apiFetch<AuthResponse>(path, {
    method: "POST",
    body,
    clientIp: await getClientIp(),
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  await setAuthCookies(result.data)
  // An employee's dashboard opens on their work after every login
  await resetDashboardView()
  await setConnectionHint(result.data.user)

  return { success: true, message: result.message }
}

export const loginAction = async (formData: FormData): Promise<FormState<LoginField>> => {
  const values = { email: formText(formData, "email") }
  const parsed = loginSchema.safeParse({
    ...values,
    password: formText(formData, "password"),
    turnstileToken: formText(formData, "turnstileToken"),
  })

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  return startSession("/auth/login", parsed.data, values)
}

/*
The sample users the backend seeds, for testers to log in without typing. Their passwords are
public in the backend's README, and keeping them here, on the server, means the client only sends
which account it wants. The admin's comes from env, as the backend seeds it from env.
*/
const DEMO_PASSWORD = "1a2s3d4f"

const demoAccounts = () => ({
  customer: { email: "customer01@example.com", password: DEMO_PASSWORD },
  technician: { email: "technician01@example.com", password: DEMO_PASSWORD },
  zoneManager: { email: "zonemanager01@example.com", password: DEMO_PASSWORD },
  admin: { email: env.DEMO_ADMIN_EMAIL, password: env.DEMO_ADMIN_PASSWORD },
})

export const demoLoginAction = async (formData: FormData): Promise<FormState<never>> => {
  const accounts = demoAccounts()
  const account = formText(formData, "account")
  const turnstileToken = formText(formData, "turnstileToken")

  if (!Object.hasOwn(accounts, account)) {
    return { success: false, message: "Unknown demo account" }
  }

  if (!turnstileToken) {
    return { success: false, message: "Wait for the bot check to finish" }
  }

  return startSession("/auth/login", {
    ...accounts[account as keyof typeof accounts],
    turnstileToken,
  })
}

// Called with the one-time code from Google's sign-in popup; the backend trades it with Google
export const googleLoginAction = async (code: string): Promise<FormState<never>> =>
  startSession("/auth/google", { code })

// Emails a code; the account is created by verifyEmailAction
export const signupAction = async (formData: FormData): Promise<FormState<SignupField>> => {
  const values = { name: formText(formData, "name"), email: formText(formData, "email") }
  const parsed = signupSchema.safeParse({
    ...values,
    password: formText(formData, "password"),
    turnstileToken: formText(formData, "turnstileToken"),
  })

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  const result = await apiFetch<{ email: string }>("/auth/register", {
    method: "POST",
    body: parsed.data,
    clientIp: await getClientIp(),
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  // The email as the backend stored it, for the code form
  return { success: true, message: result.message, values: { email: result.data.email } }
}

export const verifyEmailAction = async (
  formData: FormData,
): Promise<FormState<VerifyEmailField>> => {
  const values = { email: formText(formData, "email"), otp: formText(formData, "otp") }
  const parsed = verifyEmailSchema.safeParse(values)

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  return startSession("/auth/verify-email", parsed.data, values)
}

/*
Emails a reset code. The backend answers the same whether or not the email has an account, so
this can't be used to find out who's signed up
*/
export const forgotPasswordAction = async (
  formData: FormData,
): Promise<FormState<ForgotPasswordField>> => {
  const values = { email: formText(formData, "email") }
  const parsed = forgotPasswordSchema.safeParse({
    ...values,
    turnstileToken: formText(formData, "turnstileToken"),
  })

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  const result = await apiFetch("/auth/forgot-password", {
    method: "POST",
    body: parsed.data,
    clientIp: await getClientIp(),
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  return { success: true, message: result.message, values: { email: parsed.data.email } }
}

/*
Sets the new password with the emailed code. The backend ends every session, so this device's
cookies go too and the user logs in again with the new password
*/
export const resetPasswordAction = async (
  formData: FormData,
): Promise<FormState<ResetPasswordField>> => {
  const values = { email: formText(formData, "email"), otp: formText(formData, "otp") }
  const parsed = resetPasswordSchema.safeParse({
    ...values,
    newPassword: formText(formData, "newPassword"),
  })

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  const result = await apiFetch("/auth/reset-password", {
    method: "POST",
    body: parsed.data,
    clientIp: await getClientIp(),
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  await clearAuthCookies()

  return { success: true, message: result.message }
}

/*
Ends the session on the backend (every device, as the backend bumps the token version) and
deletes the cookies here. The cookies go even if the backend call fails, so the user is always
logged out on this device. Redirecting here, rather than on the client, re-renders the page
without the session.
*/
export const logoutAction = async () => {
  await authFetch("/auth/logout", { method: "POST" })
  await clearAuthCookies()
  redirect("/")
}

/*
Ends a session the backend no longer accepts (logged out elsewhere, token rejected) and opens the
login page. Like logout, redirecting from an action re-renders the whole page, so the navbar
drops the old session too
*/
export const loginAgainAction = async () => {
  await clearAuthCookies()
  redirect("/login")
}
