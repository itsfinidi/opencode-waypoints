import { MARK_COLORS, type Marks } from "../model/marks"
import type { Model } from "../model/types"
import { rowID, SEL } from "./selectors"

// Only plain ids and known colours are written into the stylesheet; message text never is.
const SAFE_ID = /^[A-Za-z0-9_-]+$/
const COLORS: ReadonlySet<string> = new Set(MARK_COLORS)

// The number sits in the margin to the right of the message bubble. It is absolutely
// positioned and takes no space, so it cannot change the height the app measures for a row.
const BASE =
  `${SEL.userRow}{position:relative}` +
  `${SEL.userRow}::before{position:absolute;top:4px;inset-inline-end:2px;box-sizing:border-box;min-width:16px;height:16px;padding:0 3px;` +
  `border-radius:4px;font:600 10px/16px var(--font-family-sans,system-ui,sans-serif);font-variant-numeric:tabular-nums;text-align:center;` +
  `pointer-events:none;background:var(--wp-mark,var(--v2-background-bg-layer-02,rgba(128,128,128,.18)));` +
  `color:var(--wp-mark-fg,var(--v2-text-text-muted,#8a8a8a))}`

/**
 * The stylesheet that shows each message's number on the message itself: one rule per
 * waypoint, matched by the id the app gives the row. Being plain CSS, it keeps working
 * when the virtual list destroys and recreates rows.
 */
export function numbersCSS(model: Model, marks: Marks): string {
  let css = BASE
  for (const item of model.items) {
    if (item.kind !== "waypoint" || !SAFE_ID.test(item.id) || !Number.isInteger(item.number)) continue
    const color = marks.marks[item.id]
    const mark = color !== undefined && COLORS.has(color) ? `;--wp-mark:var(--wp-${color});--wp-mark-fg:var(--wp-on-${color})` : ""
    css += `[id="${rowID(item.id)}"]::before{content:"${item.number}"${mark}}`
  }
  return css
}
