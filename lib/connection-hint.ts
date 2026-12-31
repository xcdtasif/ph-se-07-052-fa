import { isOpenRequest } from "./service-requests"
import type { ServiceRequest, User } from "./types"

/*
What the browser last knew about the user's electricity connection, in a cookie: the server reads it
to draw the right skeleton before the API answers. Only skeletons go by it, as it can be out of date
*/
export const CONNECTION_COOKIE = "connection"
export const CONNECTION_COOKIE_SECONDS = 365 * 24 * 60 * 60

export type ConnectionHint = {
  connected: boolean
  // A service request is waiting for approval or payment
  openRequest: boolean
}

// `latest` is their newest service request: an open one is always the newest
export const connectionHintOf = (
  { customer }: Pick<User, "customer">,
  latest?: ServiceRequest,
): ConnectionHint => ({
  connected: customer !== null,
  openRequest: latest !== undefined && isOpenRequest(latest),
})

export const formatConnectionHint = ({ connected, openRequest }: ConnectionHint) =>
  `${connected ? "yes" : "no"}${openRequest ? "-open" : ""}`

export const parseConnectionHint = (value: string | undefined): ConnectionHint | null => {
  const [, connected, open] = value?.match(/^(yes|no)(-open)?$/) ?? []

  return connected ? { connected: connected === "yes", openRequest: open !== undefined } : null
}
