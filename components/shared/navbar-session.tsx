"use client"

import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

import { AuthLink } from "./auth-link"
import { LogoutButton } from "./logout-button"
import { NavLink } from "./nav-link"
import { useSession } from "./session-provider"

// Desktop: Schedules, Outages, Jobs (not for employees, who can't apply), then Dashboard once logged in
export function NavbarLinks() {
  const session = useSession()

  return (
    <ul className="flex items-center gap-1">
      <li>
        <NavLink href="/schedules">Schedules</NavLink>
      </li>
      <li>
        <NavLink href="/outages">Outages</NavLink>
      </li>
      {!session?.employeeRole && (
        <li>
          <NavLink href="/jobs">Jobs</NavLink>
        </li>
      )}
      {session && (
        <li>
          <NavLink href="/dashboard">Dashboard</NavLink>
        </li>
      )}
    </ul>
  )
}

// Desktop: Log out and Account, or Log in and Sign up
export function NavbarAccount() {
  const session = useSession()

  return session ? (
    <>
      <LogoutButton />
      <Link href="/account" className={buttonVariants()}>
        Account
      </Link>
    </>
  ) : (
    <>
      <AuthLink href="/login" className={buttonVariants({ variant: "outline" })}>
        Log in
      </AuthLink>
      <AuthLink href="/signup" className={buttonVariants()}>
        Sign up
      </AuthLink>
    </>
  )
}
