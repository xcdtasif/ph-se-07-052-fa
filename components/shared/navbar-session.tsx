"use client"

import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

import { AuthLink } from "./auth-link"
import { LogoutButton } from "./logout-button"
import { NavLink } from "./nav-link"
import { useSession } from "./session-provider"
import { ThemeToggle } from "./theme-toggle"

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

/*
Desktop: the theme toggle, then Account and Log out, or Sign up and Log in. The toggle waits with
the buttons, so it appears where it stays instead of moving once they replace their placeholder
*/
export function NavbarAccount() {
  const session = useSession()

  return session ? (
    <>
      <ThemeToggle />
      <Link href="/account" className={buttonVariants({ variant: "outline" })}>
        Account
      </Link>
      <LogoutButton />
    </>
  ) : (
    <>
      <ThemeToggle />
      <AuthLink href="/signup" className={buttonVariants({ variant: "outline" })}>
        Sign up
      </AuthLink>
      <AuthLink href="/login" className={buttonVariants()}>
        Log in
      </AuthLink>
    </>
  )
}
