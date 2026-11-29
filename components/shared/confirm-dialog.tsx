"use client"

import { useTransition, type ReactNode } from "react"
import { toast } from "sonner"

import { ActionDialog } from "@/components/shared/row-actions"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

/*
A yes-or-no step before an action with no fields, such as cancelling a slot or closing a job
posting. The outcome shows as a toast; the dialog stays open on a failure.

`onSuccess` runs once the action succeeds, e.g. to close a dialog the trigger sits in. The trigger
is small for a table cell; `size="sm"` matches a card's buttons. In a row of three or more actions
it's its `icon` instead (ActionDialog), red with `destructive`.

With `optimistic`, the change shows at once instead: the dialog closes and `optimistic` sets the
caller's optimistic state inside the same transition, which React undoes by itself if the action
fails. The trigger is disabled until the action settles, so it can't be undone mid-flight
*/
export function ConfirmDialog({
  trigger,
  icon,
  title,
  description,
  submit,
  action,
  optimistic,
  onSuccess,
  size = "xs",
  destructive = false,
}: {
  trigger: string
  icon?: ReactNode
  title: string
  description: string
  submit: string
  action: () => Promise<{ success: boolean; message: string }>
  optimistic?: () => void
  onSuccess?: () => void
  size?: "xs" | "sm"
  destructive?: boolean
}) {
  const [pending, startTransition] = useTransition()

  const run = (close: () => void) => {
    if (optimistic) {
      close()
    }

    startTransition(async () => {
      optimistic?.()
      const result = await action()

      if (result.success) {
        toast.success(result.message)
        close()
        onSuccess?.()
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <ActionDialog
      label={trigger}
      icon={icon}
      destructive={destructive}
      trigger={
        <Button
          variant="outline"
          size={size}
          className={size === "sm" ? "text-sm" : undefined}
          disabled={pending}
        />
      }
    >
      {(close) => (
        <DialogContent className="grid-cols-1 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep it</DialogClose>
            <Button onClick={() => run(close)} disabled={pending}>
              {pending ? "Saving…" : submit}
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </ActionDialog>
  )
}
