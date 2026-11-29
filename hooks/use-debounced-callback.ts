"use client"

import { useCallback, useEffect, useRef } from "react"

/*
Calls `callback` once calls stop for `delay` ms, with the last call's arguments: typing in a
search box applies on a pause instead of at every key. The latest `callback` runs, so it sees the
current URL and state. `cancel` drops a waiting call, for when the change applies at once instead
(Enter, picking an option); leaving the page drops it too, so it can't navigate afterwards
*/
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay: number,
) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const latest = useRef(callback)

  useEffect(() => {
    latest.current = callback
  })

  useEffect(() => () => clearTimeout(timer.current), [])

  const cancel = useCallback(() => clearTimeout(timer.current), [])

  const debounced = useCallback(
    (...args: Args) => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => latest.current(...args), delay)
    },
    [delay],
  )

  return [debounced, cancel] as const
}
