"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { useFormStatus } from "react-dom"

import { PageHeader } from "@/components/shared/page-header"
import { ScrollFade } from "@/components/ui/scroll-fade"
import {
  isSectionPath,
  type DashboardSection,
  type DashboardSide,
  type DashboardView,
} from "@/lib/dashboard"
import { cn } from "@/lib/utils"

import { openDashboardAction } from "../_actions/view-actions"
import { ViewSwitch } from "./view-switch"

const OVERVIEW: DashboardSection = { href: "/dashboard", label: "Overview" }

/*
Semibold like the navbar links. The page on show is in full colour with a bar under it, sitting on
the row's line. The first tab (Overview) has no left padding, so its text lines up with the heading
and the content
*/
const tabClass = (active: boolean) =>
  cn(
    "focus-visible:ring-ring/50 relative flex h-10 first:pl-0 first:after:left-0 shrink-0 items-center rounded-md px-3 text-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-inset",
    active
      ? "text-foreground after:bg-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full"
      : "text-muted-foreground hover:text-foreground",
  )

// Overview of the side on show when it isn't the saved one: saves it on the way, like the switch
function OpenSideButton({ label }: { label: string }) {
  const { pending } = useFormStatus()

  return (
    <button type="submit" disabled={pending} className={tabClass(false)}>
      {label}
    </button>
  )
}

/*
The side on show is the one the page belongs to, so an employee who opens Connection from the
home page sees their personal tabs; on the overview, which both sides share, it's the saved one
*/
const sideFor = (sides: DashboardSide[], savedView: DashboardView, pathname: string) =>
  sides.find(({ sections }) => sections.some(({ href }) => isSectionPath(href, pathname))) ??
  sides.find(({ view }) => view === savedView) ??
  sides[0]

/*
Every dashboard page's top: the Dashboard heading with (for an employee) the switch to the other
side, then the tabs, the overview and the side's pages. On a phone the tabs scroll sideways
within the content width (ScrollFade, like the status pills), starting at the current tab
*/
export function DashboardHeader({
  sides,
  savedView,
}: {
  sides: DashboardSide[]
  savedView: DashboardView
}) {
  const pathname = usePathname()
  const side = sideFor(sides, savedView, pathname)
  const navRef = useRef<HTMLElement>(null)

  // Centres the current tab in a row that scrolls, without moving the page
  useEffect(() => {
    const row = navRef.current?.firstElementChild
    const tab = row?.querySelector<HTMLElement>('[aria-current="page"]')

    if (row && tab) {
      row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2
    }
  }, [pathname])

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Dashboard" action={side.view && <ViewSwitch view={side.view} />} />
      <nav ref={navRef} aria-label="Dashboard" className="border-foreground/25 border-b">
        {/* relative: the tabs' offsetLeft is measured from the row that scrolls */}
        <ScrollFade className="relative">
          <div className="flex w-max">
            {side.view && side.view !== savedView ? (
              <form action={openDashboardAction.bind(null, side.view)} className="flex">
                <OpenSideButton label={OVERVIEW.label} />
              </form>
            ) : (
              <Tab section={OVERVIEW} active={pathname === OVERVIEW.href} />
            )}
            {side.sections.map((section) => (
              <Tab
                key={section.href}
                section={section}
                active={isSectionPath(section.href, pathname)}
              />
            ))}
          </div>
        </ScrollFade>
      </nav>
    </div>
  )
}

function Tab({ section, active }: { section: DashboardSection; active: boolean }) {
  return (
    <Link
      href={section.href}
      aria-current={active ? "page" : undefined}
      className={tabClass(active)}
    >
      {section.label}
    </Link>
  )
}

// Before the user is known: the heading, then the tabs' row, empty at its height
export function DashboardHeaderSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Dashboard" />
      {/* The tabs differ by role, so their row stays empty at its height until they arrive */}
      <div className="border-foreground/25 h-10.25 border-b" aria-hidden="true" />
    </div>
  )
}
