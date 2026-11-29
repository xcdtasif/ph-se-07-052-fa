import { NextResponse, type NextRequest } from "next/server"

import { apiFetch } from "@/lib/api"
import {
  AUTH_COOKIE_NAMES,
  toAuthCookies,
  tokenExpiry,
  tokenRole,
  type AuthCookie,
} from "@/lib/auth-cookies"
import { canOpen } from "@/lib/dashboard"
import { safeRedirectPath } from "@/lib/redirect"
import type { EmployeeRole, AuthResponse, User } from "@/lib/types"

/*
Keeps the session going, sends logged-in users away from the login and signup pages, logged-out
ones from the dashboard to log in, and each role away from another role's dashboard pages to
their own dashboard (the role comes from the access token, checked with the backend before
sending anyone away). It reads the access token's expiry without verifying it (the
secret stays on the backend), so it only decides when to refresh and where to send the user. The
backend still checks every request, a role's pages included.
*/

const GUEST_ONLY_ROUTES = ["/login", "/signup"]

// Pages for logged-in users; the status emails link to /dashboard
const PROTECTED_ROUTES = ["/dashboard", "/account"]

// Refresh a little early so the token doesn't expire while the page renders
const EXPIRY_MARGIN_MS = 10_000

type SessionState = {
  loggedIn: boolean
  // The access token's role; undefined when it doesn't say, or no one is logged in
  role?: EmployeeRole | null
  // New tokens from a refresh, to store on the response
  refreshed?: AuthCookie[]
  // The backend rejected the session, so both cookies are removed
  cleared?: boolean
}

const matches = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`)

const isGuestOnly = (pathname: string) =>
  GUEST_ONLY_ROUTES.some((route) => matches(pathname, route))

const isProtected = (pathname: string) => PROTECTED_ROUTES.some((route) => matches(pathname, route))

const isUnexpired = (token: string) =>
  (tokenExpiry(token)?.getTime() ?? 0) > Date.now() + EXPIRY_MARGIN_MS

// Vercel sets X-Forwarded-For to the visitor's address, replacing what the browser sent
const clientIpOf = (request: NextRequest) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null

/*
Asks the backend whether the access token still works. Without this, a logged-out (on another
device), banned or deleted user with an unexpired token would be sent away from the login page
with no way to log in again until the token expires.
*/
const confirmAccessToken = async (
  accessToken: string,
  clientIp: string | null,
): Promise<SessionState> => {
  const result = await apiFetch<User>("/users/me", { accessToken, clientIp })

  if (result.success) {
    return { loggedIn: true }
  }

  // 401: session ended or token rejected, 403: account banned
  if (result.statusCode === 401 || result.statusCode === 403) {
    return { loggedIn: false, cleared: true }
  }

  // Backend unreachable or failing: keep trusting the token
  return { loggedIn: true }
}

const readSession = async (request: NextRequest): Promise<SessionState> => {
  const clientIp = clientIpOf(request)
  const accessToken = request.cookies.get("accessToken")?.value

  if (accessToken && isUnexpired(accessToken)) {
    const role = tokenRole(accessToken)

    // Only where the token would lock the user out; elsewhere the page asks the backend anyway
    return isGuestOnly(request.nextUrl.pathname)
      ? { ...(await confirmAccessToken(accessToken, clientIp)), role }
      : { loggedIn: true, role }
  }

  const refreshToken = request.cookies.get("refreshToken")?.value

  if (!refreshToken) {
    return { loggedIn: false }
  }

  const result = await apiFetch<AuthResponse>("/auth/refresh-token", {
    method: "POST",
    body: { refreshToken },
    clientIp,
  })

  if (result.success) {
    return {
      loggedIn: true,
      role: tokenRole(result.data.accessToken),
      refreshed: toAuthCookies(result.data),
    }
  }

  // 401: refresh token expired, session ended or account gone, 403: account banned
  if (result.statusCode === 401 || result.statusCode === 403) {
    return { loggedIn: false, cleared: true }
  }

  // Backend unreachable or failing: treat as logged out for this request only
  return { loggedIn: false }
}

/*
Whether the user may open a role's page. The token's role answers at once; it was copied at login
and lasts as long as the token (a day), so a refusal is checked with the backend first, in case
the user was hired or their job ended since
*/
const mayOpen = async (request: NextRequest, role: EmployeeRole | null, pathname: string) => {
  if (canOpen(role, pathname)) {
    return true
  }

  const accessToken = request.cookies.get("accessToken")?.value
  const me = accessToken
    ? await apiFetch<User>("/users/me", { accessToken, clientIp: clientIpOf(request) })
    : null

  // Backend unreachable or failing: go by the token
  return me?.success ? canOpen(me.data.employee?.role ?? null, pathname) : false
}

/*
Where to send the user instead of the requested page, or null to let them in. Never for a server
action (a POST to the page it's used on, marked by Next-Action): its caller expects the action's
result, not a page, so a redirect would throw "An unexpected response was received from the
server". The action runs instead, the backend refuses it (401 once the session has ended, 403 for
another role) and the form or dialog shows that message; the next page opened is redirected
*/
const redirectFor = async (
  request: NextRequest,
  { loggedIn, role }: Pick<SessionState, "loggedIn" | "role">,
): Promise<URL | null> => {
  const { pathname, search, searchParams } = request.nextUrl

  if (request.headers.has("next-action")) {
    return null
  }

  if (loggedIn && isGuestOnly(pathname)) {
    return new URL(safeRedirectPath(searchParams.get("redirectTo")), request.url)
  }

  if (!loggedIn && isProtected(pathname)) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("redirectTo", `${pathname}${search}`)

    return loginUrl
  }

  // Another role's page: their own dashboard instead
  if (loggedIn && role !== undefined && !(await mayOpen(request, role, pathname))) {
    return new URL("/dashboard", request.url)
  }

  return null
}

export async function proxy(request: NextRequest) {
  const session = await readSession(request)
  const { refreshed, cleared } = session

  // Update the request's cookies too, so this render already uses the new tokens
  for (const { name, value } of refreshed ?? []) {
    request.cookies.set(name, value)
  }

  if (cleared) {
    for (const name of AUTH_COOKIE_NAMES) {
      request.cookies.delete(name)
    }
  }

  const redirectUrl = await redirectFor(request, session)
  const response = redirectUrl
    ? NextResponse.redirect(redirectUrl)
    : NextResponse.next({ request: { headers: request.headers } })

  for (const { name, value, options } of refreshed ?? []) {
    response.cookies.set(name, value, options)
  }

  if (cleared) {
    for (const name of AUTH_COOKIE_NAMES) {
      // Expires in the past rather than Max-Age=0, which Next drops when it passes cookies to the render
      response.cookies.delete({ name, path: "/" })
    }
  }

  return response
}

export const config = {
  // Every page, but not API routes, Next.js assets or files with an extension
  matcher: ["/((?!api/|_next/static|_next/image|.*\\..*).*)"],
}
