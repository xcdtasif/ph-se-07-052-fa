import { cn } from "@/lib/utils"

type ClippedWordsProps = {
  text: string
  // Muted words after the text, e.g. " · Mirpur 10" after a slot's times; never the first word
  after?: string
  // Inside a link with the `group` class: underline every word while it's hovered
  underline?: boolean
}

/*
Text that ends in "…" after the last whole word that fits, for an element with `truncate`, e.g.
a table cell. Every word after the first is an inline-block, which the "…" hides whole rather
than cutting. The first word stays inline, so a word too long for the space is cut midway
instead of leaving only "…". A word's leading space is a non-breaking one inside it, so no space
is left before the "…". A comma, semicolon or colon after a word starts the next one instead, so
it goes with the word it leads to: "Mirpur 10, Block C…", never "Block C,…". Underlines don't
reach into inline-blocks, so each word underlines itself.
Table cells wrap plain text in this by themselves (TableCell)
*/
// Each word after the first with its non-breaking leading space, and the punctuation the word
// before it ended in: ["Mirpur", " 10", ", Block"]
const tokensOf = (words: string[]) =>
  words.map((word, index) => {
    const last = index === words.length - 1
    const lead = index > 0 ? (/[,;:]$/.exec(words[index - 1])?.[0] ?? "") + " " : ""

    return lead + (last ? word : word.replace(/[,;:]$/, ""))
  })

export function ClippedWords({ text, after, underline = false }: ClippedWordsProps) {
  const words = tokensOf(text.trim().split(/\s+/))
  const muted =
    after
      ?.trim()
      .split(/\s+/)
      .map((word) => ` ${word}`) ?? []

  return [
    ...words.map((word, index) => ({ word, index, muted: false })),
    ...muted.map((word, index) => ({ word, index: words.length + index, muted: true })),
  ].map(({ word, index, muted: isMuted }) => (
    <span
      key={index}
      className={cn(
        index > 0 && "inline-block",
        isMuted && "text-muted-foreground",
        underline && "decoration-muted-foreground/60 underline-offset-4 group-hover:underline",
      )}
    >
      {word}
    </span>
  ))
}
