import { Suspense } from "react"

import { HomeLink } from "./home-link"
import { MenuButton, MobileMenu } from "./mobile-menu"
import { NavbarAccount, NavbarLinks } from "./navbar-session"
import { ThemeToggle } from "./theme-toggle"

/*
Desktop: the brand, the links centred together, the theme toggle and account buttons.
Smaller screens: the brand, the theme toggle and a menu button. The parts that depend on the
session (useSession) stream in at the same size as their placeholders.
*/
export function Navbar() {
  return (
    <header className="bg-card sticky top-0 z-40 border-b">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 lg:grid lg:grid-cols-[1fr_auto_1fr]"
      >
        <HomeLink className="justify-self-start text-lg font-semibold" />
        {/* The links differ by session, so their place stays empty (at the bar's height) until it loads */}
        <div className="hidden lg:block">
          <Suspense fallback={<div className="h-8" aria-hidden="true" />}>
            <NavbarLinks />
          </Suspense>
        </div>
        <div className="hidden items-center gap-2 justify-self-end lg:flex">
          <ThemeToggle />
          {/*
          The buttons differ by session too, so their place stays empty until it loads, as wide as
          Log in and Sign up. The buttons keep their own width
          */}
          <div className="flex gap-2">
            <Suspense fallback={<div className="h-8 w-35" aria-hidden="true" />}>
              <NavbarAccount />
            </Suspense>
          </div>
        </div>
        {/* The menu button's placeholder is its own size, so the toggle needn't wait for it */}
        <div className="ml-auto flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <Suspense fallback={<MenuButton disabled />}>
            <MobileMenu />
          </Suspense>
        </div>
      </nav>
    </header>
  )
}
