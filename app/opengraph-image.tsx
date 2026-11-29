import { ImageResponse } from "next/og"

/*
The picture links show when shared, for every page: the brand and what the site is for, in the
site's own neutral colours. Built once at build time
*/
export const alt = "GridLine: load shedding schedules and outage reports"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "0 96px",
        gap: 24,
        background: "#0a0a0a",
        color: "#fafafa",
      }}
    >
      <div style={{ fontSize: 112, fontWeight: 700, letterSpacing: -4 }}>GridLine</div>
      <div style={{ fontSize: 44, color: "#a1a1a1", lineHeight: 1.3 }}>
        Load shedding schedules and outage reports for your area
      </div>
    </div>,
    size,
  )
}
