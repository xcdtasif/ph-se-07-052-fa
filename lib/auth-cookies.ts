import "server-only"
import { cookies } from "next/headers"

import { env } from "@/config/env"
import { EMPLOYEE_ROLES, type EmployeeRole, type Tokens } from "@/lib/types"

export const AUTH_COOKIE_NAMES = ["accessToken", "refreshToken"] as const

export type AuthCookie = {
  name: (typeof AUTH_COOKIE_NAMES)[number]
  value: string
  options: { httpOnly: true; secure: boolean; sameSite: "lax"; path: "/"; expires?: Date }
}

/*
A JWT's claims, read without verifying it (only the backend has the secret). They only decide how
long the browser keeps the cookie and where the proxy sends the user; the backend still checks
the token, and reads the user's role itself, on every request
*/
const tokenClaims = (token: string): Record<string, unknown> => {
  try {
    const claims: unknown = JSON.parse(
      Buffer.from(token.split(".")[1] ?? "", "base64url").toString(),
    )

    return typeof claims === "object" && claims !== null ? (claims as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export const tokenExpiry = (token: string): Date | undefined => {
  const { exp } = tokenClaims(token)

  return typeof exp === "number" ? new Date(exp * 1000) : undefined
}

/*
The employee role an access token was issued with: null for a non-employee, undefined when the
token doesn't say (one issued before tokens carried it), so the caller leaves the page to decide
*/
export const tokenRole = (token: string): EmployeeRole | null | undefined => {
  const { role } = tokenClaims(token)

  if (role === null) {
    return null
  }

  return EMPLOYEE_ROLES.find((known) => known === role)
}

/*
The tokens as httpOnly cookies on this app's domain, so scripts in the browser can't read them.
Each cookie lasts as long as its token
*/
export const toAuthCookies = (tokens: Tokens): AuthCookie[] =>
  AUTH_COOKIE_NAMES.map((name) => ({
    name,
    value: tokens[name],
    options: {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: tokenExpiry(tokens[name]),
    },
  }))

// Stores the tokens from a login, signup or password change, from a server action
export const setAuthCookies = async (tokens: Tokens) => {
  const cookieStore = await cookies()

  for (const { name, value, options } of toAuthCookies(tokens)) {
    cookieStore.set(name, value, options)
  }
}

// Deletes both auth cookies on this domain
export const clearAuthCookies = async () => {
  const cookieStore = await cookies()

  for (const name of AUTH_COOKIE_NAMES) {
    cookieStore.delete({ name, path: "/" })
  }
}
