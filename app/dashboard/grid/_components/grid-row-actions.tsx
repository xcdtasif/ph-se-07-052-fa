"use client"

import { Trash2 } from "lucide-react"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { RowActions } from "@/components/shared/row-actions"

import { deleteGridAction, type GridItem, type GridKind } from "../_actions/grid-actions"
import { deleteDescription } from "../_lib/delete-description"
import { GridDialog } from "./grid-dialog"

// What each kind holds, which its actions add: a zone's feeders, a feeder's areas
const CHILD: Record<GridKind, GridKind | null> = { zone: "feeder", feeder: "area", area: null }

/*
A zone's, feeder's or area's actions: adding what it holds (a feeder to a zone, an area to a
feeder), editing it and deleting it, as icons for a zone or feeder and as words for an area. The backend refuses a delete while
anything depends on it
*/
export function GridRowActions({ kind, item }: { kind: GridKind; item: GridItem }) {
  const child = CHILD[kind]

  return (
    <RowActions label={`${item.name}: actions`}>
      {child && <GridDialog kind={child} parentId={item.id} />}
      <GridDialog kind={kind} item={item} />
      <ConfirmDialog
        trigger="Delete"
        icon={<Trash2 />}
        destructive
        title={`Delete ${kind}?`}
        description={deleteDescription(item)}
        submit="Delete"
        action={deleteGridAction.bind(null, kind, item.id)}
      />
    </RowActions>
  )
}
