"use client"

import { Moon, Sun, SunMoon } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"

type Theme = "light" | "dark" | "system"

// Each press moves to the next choice: System, Light, Dark, then System again
const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" }

const CHOICES: Record<Theme, { label: string; icon: typeof Sun }> = {
  system: { label: "System", icon: SunMoon },
  light: { label: "Light", icon: Sun },
  dark: { label: "Dark", icon: Moon },
}

// False on the server and while hydrating, true after: the saved choice is only known then
const subscribe = () => () => {}
const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )

/*
Until the page is interactive: all three icons, CSS showing the one for the choice the theme
provider's script put on <html> (`data-theme-choice`) before the page painted, System when there's
none (JavaScript off). The server can't read localStorage, so it can't pick one itself
*/
function ChoiceFromHtml() {
  return (
    <>
      <SunMoon
        className="size-5 in-data-[theme-choice=dark]:hidden in-data-[theme-choice=light]:hidden"
        aria-hidden="true"
      />
      <Sun className="hidden size-5 in-data-[theme-choice=light]:block" aria-hidden="true" />
      <Moon className="hidden size-5 in-data-[theme-choice=dark]:block" aria-hidden="true" />
      <span className="sr-only">Theme</span>
    </>
  )
}

/*
One button cycling System, Light and Dark, showing the current choice: a sun and moon, a sun or
a moon, with the choice as its name and tooltip. Once interactive it follows next-themes, another
tab's change too; the script reads the new choice on the next load
*/
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const mounted = useMounted()
  const current = mounted ? ((theme ?? "system") as Theme) : undefined
  const choice = current && CHOICES[current]

  return (
    <Button
      variant="ghost"
      size="icon"
      title={choice && `Theme: ${choice.label}`}
      onClick={() => current && setTheme(NEXT[current])}
    >
      {choice ? (
        <>
          <choice.icon className="size-5" aria-hidden="true" />
          <span className="sr-only">Theme: {choice.label}</span>
        </>
      ) : (
        <ChoiceFromHtml />
      )}
    </Button>
  )
}
