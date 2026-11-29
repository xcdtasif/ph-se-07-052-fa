"use client"

import { FileText } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { ClippedWords } from "@/components/shared/clipped-words"
import { formatFileSize } from "@/lib/format"

// Drawn at this width in CSS pixels, sharper on high-density screens
const THUMBNAIL_WIDTH = 96

type PdfJs = typeof import("pdfjs-dist")

/*
pdf.js and one worker for it load the first time a CV is picked, so no other page carries them,
and stay for the next pick. The worker is handed to each document rather than set globally: a
document that makes its own from a global port shuts it down when closed, and the next pick,
starting before that finishes, would fail as if its PDF were broken
*/
let pdfjs: Promise<{ lib: PdfJs; worker: InstanceType<PdfJs["PDFWorker"]> }> | undefined

const loadPdfJs = () =>
  (pdfjs ??= import("pdfjs-dist").then((lib) => ({
    lib,
    worker: lib.PDFWorker.create({
      port: new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), {
        type: "module",
      }),
    }),
  })))

type Preview = "drawing" | "drawn" | "unavailable"

/*
The chosen CV's first page, its name and size, so the applicant sees it's the right file before
sending it. pdf.js is stricter than most PDF readers: some files that open elsewhere (a damaged
cross-reference table it can't repair while drawing) don't draw here. That isn't the file being
refused, since the backend only checks that it starts like a PDF, so the thumbnail just keeps the
file icon; the reason goes to the console
*/
export function CvPreview({ file }: { file: File }) {
  const frame = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState<{ file: File; state: Preview }>({
    file,
    state: "drawing",
  })

  // A newly picked file starts drawing again
  if (preview.file !== file) {
    setPreview({ file, state: "drawing" })
  }

  /*
  Each file is drawn on a canvas of its own, shown once it's done, so a pick made while the last
  one is still drawing never shares its canvas. Leaving or picking again stops the old drawing
  */
  useEffect(() => {
    let cancelled = false
    let stop: (() => void) | undefined

    const draw = async () => {
      const { lib, worker } = await loadPdfJs()
      const task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), worker })
      stop = () => void task.destroy()

      if (cancelled) {
        return stop()
      }

      const page = await (await task.promise).getPage(1)
      const scale =
        (THUMBNAIL_WIDTH * window.devicePixelRatio) / page.getViewport({ scale: 1 }).width
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement("canvas")
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      canvas.className = "block h-auto w-full"
      canvas.setAttribute("role", "img")
      canvas.setAttribute("aria-label", "The CV's first page")
      await page.render({ canvas, viewport }).promise

      return canvas
    }

    draw().then(
      (canvas) => {
        if (!cancelled && canvas) {
          frame.current?.replaceChildren(canvas)
          setPreview({ file, state: "drawn" })
        }
      },
      (error: unknown) => {
        if (!cancelled) {
          console.warn("CV preview failed", error)
          setPreview({ file, state: "unavailable" })
        }
      },
    )

    return () => {
      cancelled = true
      stop?.()
      frame.current?.replaceChildren()
    }
  }, [file])

  const { state } = preview

  return (
    <div className="bg-muted/40 flex items-center gap-4 rounded-lg border p-3">
      <div
        className="bg-background relative flex shrink-0 items-center justify-center overflow-hidden rounded border shadow-xs"
        style={{ width: THUMBNAIL_WIDTH, minHeight: THUMBNAIL_WIDTH * 1.3 }}
      >
        {/* The drawn page goes in here; React leaves it alone */}
        <div ref={frame} className={state === "drawn" ? "w-full" : "hidden"} />
        {state !== "drawn" && (
          <FileText
            className={`text-muted-foreground size-8 ${state === "drawing" ? "animate-pulse" : ""}`}
            strokeWidth={1.5}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1 text-sm">
        <span className="truncate font-medium" title={file.name}>
          <ClippedWords text={file.name} />
        </span>
        <span className="text-muted-foreground">PDF · {formatFileSize(file.size)}</span>
      </div>
    </div>
  )
}
