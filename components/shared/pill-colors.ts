/*
The coloured badges' and status pills' colours, one per meaning: red = power off now, needs
action or turned down, amber = waiting, blue = under way or approved, green (emerald) = done or restored,
grey = cancelled, dismissed or over. Each is a pale tint with dark text, and in dark mode a faint
tint of the hue with light text. Within one kind of status no two share a colour
*/
export const PILL_COLORS = {
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-400/15 dark:text-blue-300",
  emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300",
  gray: "bg-gray-200 text-gray-800 dark:bg-gray-400/15 dark:text-gray-300",
  red: "bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-300",
} as const
