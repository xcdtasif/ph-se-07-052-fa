"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { env } from "@/config/env"
import type { DashboardView } from "@/lib/dashboard"
import { VIEW_COOKIE } from "@/lib/dashboard-view"

/*
Opens a side of the dashboard (work or personal) at its overview, from any dashboard page: the
switch, or the Overview tab when the side on show isn't the one saved
*/
export const openDashboardAction = async (view: DashboardView) => {
  ;(await cookies()).set(VIEW_COOKIE, view, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  })
  redirect("/dashboard")
}
