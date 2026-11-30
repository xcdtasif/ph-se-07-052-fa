"use client"

import { createContext, use, useState, type ReactNode } from "react"

import type { TimelineBlock, TimelineSlot } from "@/components/shared/slot-timeline"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

// A window the backend refused for overlapping a slot on this feeder; the slot being moved isn't it
type SlotClash = { feederId: string; startsAt: string; endsAt: string; exceptId?: string }

const ClashContext = createContext<{
  clash: SlotClash | null
  setClash: (clash: SlotClash | null) => void
}>({ clash: null, setClash: () => {} })

/*
The week's last refused window, so the block it overlaps can be outlined: set when Add slot or
Edit is refused for an overlap, cleared when a slot is saved
*/
export function SlotClashProvider({ children }: { children: ReactNode }) {
  const [clash, setClash] = useState<SlotClash | null>(null)

  return <ClashContext value={{ clash, setClash }}>{children}</ClashContext>
}

export const useSlotClash = () => use(ClashContext)

// The backend's check: same feeder, not cancelled, and the windows overlap (touching is fine)
const collides = (slot: TimelineSlot, clash: SlotClash | null) =>
  clash !== null &&
  slot.feederId === clash.feederId &&
  slot.id !== clash.exceptId &&
  slot.status !== "CANCELLED" &&
  slot.startsAt < clash.endsAt &&
  slot.endsAt > clash.startsAt

// Closes a block's dialog once an action inside it succeeds
const BlockDialogContext = createContext<() => void>(() => {})

export const useCloseBlockDialog = () => use(BlockDialogContext)

const CLASH_OUTLINE = "z-10 ring-2 ring-red-600 ring-offset-2 dark:ring-red-400"

/*
A slot on the Zone Manager's timeline. With actions (Edit, Cancel) it's a button that opens the
slot's details with them; without (it has started, or is cancelled) it's read-only. Either way it's
outlined when it's the slot a refused window overlaps
*/
export function ZoneSlotBlock({
  block,
  title,
  description,
  actions,
}: {
  block: TimelineBlock
  title: string
  description: string
  actions?: ReactNode
}) {
  const { clash } = useSlotClash()
  const [open, setOpen] = useState(false)
  const className = cn(block.className, collides(block.slot, clash) && CLASH_OUTLINE)
  const text = (
    <span aria-hidden="true" className="truncate">
      {block.text}
    </span>
  )

  if (!actions) {
    return (
      <span
        role="img"
        tabIndex={0}
        title={block.label}
        aria-label={block.label}
        className={className}
        style={block.style}
      >
        {text}
      </span>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        title={block.label}
        aria-label={block.label}
        className={cn(className, "cursor-pointer hover:brightness-95 dark:hover:brightness-125")}
        style={block.style}
      >
        {text}
      </DialogTrigger>
      <DialogContent className="grid-cols-1 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <BlockDialogContext value={() => setOpen(false)}>{actions}</BlockDialogContext>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
