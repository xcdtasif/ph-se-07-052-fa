"use client"

import Link from "next/link"
import { createContext, use, useState, type ReactElement, type ReactNode } from "react"

import { buttonVariants } from "@/components/ui/button"
import { Dialog, DialogTrigger } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

// True inside RowActions, where each action is an icon button
const IconsContext = createContext(false)

// Whether this action sits in a table row's actions, drawn as an icon
export const useRowIcons = () => use(IconsContext)

/*
A row action's small square button: outline, filled for the usual next step (`primary`), red for
an action like Delete (`destructive`)
*/
export const rowIconClass = ({
  destructive = false,
  primary = false,
}: { destructive?: boolean; primary?: boolean } = {}) =>
  cn(
    buttonVariants({ variant: primary ? "default" : "outline", size: "icon-xs" }),
    destructive && "text-destructive hover:text-destructive",
  )

// An icon given as an element (<Pencil />), as a server component can't hand a component over
const IconOf = ({ icon }: { icon: ReactNode }) => (
  <span aria-hidden="true" className="contents">
    {icon}
  </span>
)

/*
A table row's actions as icon buttons side by side, each named by `aria-label` and `title`, so
the column stays narrow and every table's look alike. `children` are the actions (ActionDialog,
ActionLink, or a dialog built on them such as ConfirmDialog); `label` names the group for screen
readers, e.g. "Dhanmondi: actions"
*/
export function RowActions({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex gap-3">
      <IconsContext value>{children}</IconsContext>
    </div>
  )
}

type TriggerProps = {
  label: string
  icon?: ReactNode
  // The button outside a row, e.g. Add zone at the top of the page
  trigger: ReactElement
  destructive?: boolean
  primary?: boolean
}

/*
A dialog's trigger: its `icon` in a row's actions, else `trigger` labelled `label`. For a dialog
that keeps its own open state; ActionDialog uses it too
*/
export function ActionTrigger({ label, icon, trigger, destructive, primary }: TriggerProps) {
  const icons = useRowIcons()

  return icons && icon ? (
    <DialogTrigger
      render={<button type="button" aria-label={label} title={label} />}
      className={rowIconClass({ destructive, primary })}
    >
      <IconOf icon={icon} />
    </DialogTrigger>
  ) : (
    <DialogTrigger render={trigger}>{label}</DialogTrigger>
  )
}

/*
An action that opens a dialog, with ActionTrigger's button. `children` is the dialog's content,
given a `close` to call once the action succeeds
*/
export function ActionDialog({
  children,
  ...trigger
}: TriggerProps & { children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <ActionTrigger {...trigger} />
      {children(() => setOpen(false))}
    </Dialog>
  )
}

/*
A link among a row's actions, e.g. Edit: its `icon` in a row's actions, else styled by
`className`. With `download` it's a file, so a plain link the browser saves
*/
export function ActionLink({
  href,
  label,
  icon,
  className,
  download = false,
}: {
  href: string
  label: string
  icon?: ReactNode
  className?: string
  download?: boolean
}) {
  const icons = useRowIcons()
  const asIcon = icons && icon
  const props = {
    href,
    "aria-label": asIcon ? label : undefined,
    title: asIcon ? label : undefined,
    className: asIcon ? rowIconClass() : className,
    children: asIcon ? <IconOf icon={icon} /> : label,
  }

  return download ? <a {...props} download /> : <Link {...props} />
}
