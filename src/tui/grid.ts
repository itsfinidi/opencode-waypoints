// The grid of squares in the terminal's sidebar: the same items as Desktop's strip (days,
// compactions, the window with its gaps, the ★ filter), laid out as rows of text cells like
// `[  7]`. Every cell of a session has the same width, the width of its largest number, so a
// row never ends in a cut cell. The component draws the cells side by side with no spacing.
import { dayOf } from "../dates"
import { withDays } from "../model/days"
import { visibleItems, type MarkColor, type Marks } from "../model/marks"
import type { MessageID, Model } from "../model/types"
import { MIN_SLOTS, windowItems } from "../model/window"

export type GridCell =
  | { kind: "waypoint"; id: MessageID; number: number; label: string; color?: MarkColor; dim: boolean }
  | { kind: "pending"; id: MessageID; label: string }
  | { kind: "gap"; from: number; to: number; target: number; label: string }

export type GridLine =
  | { kind: "cells"; cells: GridCell[] }
  | { kind: "day"; created: number }
  | { kind: "compaction"; status: "running" | "completed"; reason: "auto" | "manual"; created: number }

/** A whole number of columns or rows; anything else is 0. */
const whole = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0)

/** The digits of the largest number, two at least. */
const digits = (count: number) => String(Math.max(whole(count), 99)).length

/** Columns of one cell: `[`, the number right-aligned, `]`. 1000 messages or more widen every cell. */
export function cellWidth(count: number): number {
  return digits(count) + 2
}

/**
 * How many cells fit in a row of the slot's `width` columns, and how many slots the window gets
 * from its `height` rows: all but the header and one spare row. Never fewer than `MIN_SLOTS`,
 * even when the sidebar is too small for them; the rows then run past its bottom, never its side.
 */
export function gridLayout(width: number, height: number, count: number): { perRow: number; slots: number } {
  const perRow = Math.max(1, Math.floor(whole(width) / cellWidth(count)))
  const rows = Math.max(0, whole(height) - 2)
  return { perRow, slots: Math.max(MIN_SLOTS, perRow * rows) }
}

/** `text` between brackets, right-aligned in a cell of `width` columns. */
const label = (text: string, width: number) => `[${text.padStart(width - 2)}]`

/** `mark` between brackets, as centred as the cell allows, leaning right like the numbers. */
const symbol = (mark: string, width: number) => {
  const inner = width - 2
  const left = Math.ceil((inner - 1) / 2)
  return `[${" ".repeat(left)}${mark}${" ".repeat(inner - 1 - left)}]`
}

/**
 * The lines of the grid: `visibleItems`, its days, then the window around `focus` (an index among
 * the visible waypoints) with `layout.slots`. Cells fill rows of `layout.perRow`; a day or a
 * compaction ends the row and takes a line of its own. A gap is one cell `[ … ]`, a pending prompt
 * one cell `[ · ]` without a number. A waypoint is `dim` when `emptyText` says it has no text.
 */
export function gridRows(
  model: Model,
  marks: Marks,
  onlyMarked: boolean,
  focus: number,
  layout: { perRow: number; slots: number },
  emptyText: (id: MessageID) => boolean,
): GridLine[] {
  const width = cellWidth(model.count)
  const perRow = Math.max(1, whole(layout.perRow))
  const rows = withDays(visibleItems(model, marks, onlyMarked), dayOf)
  const entries = windowItems(rows, focus, layout.slots, marks.marks)

  const lines: GridLine[] = []
  let row: GridCell[] = []
  const close = () => {
    if (row.length > 0) lines.push({ kind: "cells", cells: row })
    row = []
  }
  const add = (cell: GridCell) => {
    row.push(cell)
    if (row.length >= perRow) close()
  }

  for (const entry of entries) {
    if (entry.kind === "waypoint") {
      const color = marks.marks[entry.id]
      const cell: GridCell = { kind: "waypoint", id: entry.id, number: entry.number, label: label(String(entry.number), width), dim: emptyText(entry.id) }
      if (color !== undefined) cell.color = color
      add(cell)
    } else if (entry.kind === "pending") add({ kind: "pending", id: entry.id, label: symbol("·", width) })
    else if (entry.kind === "gap") add({ kind: "gap", from: entry.from, to: entry.to, target: entry.target, label: symbol("…", width) })
    else if (entry.kind === "day") {
      close()
      lines.push({ kind: "day", created: entry.created })
    } else {
      close()
      lines.push({ kind: "compaction", status: entry.status, reason: entry.reason, created: entry.created })
    }
  }
  close()
  return lines
}
