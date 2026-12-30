// The grid in the terminal's sidebar: the same items as Desktop's strip (compactions, the window
// with its gaps, the ★ filter), laid out as rows of numbers under the name of their day. Every cell
// of a session has the same width, that of its largest number with a column at each side, and one
// more column after it, where a compaction goes: the numbers stand in columns whatever is between.
import { dayOf } from "../dates"
import { guard } from "../guard"
import { withDays } from "../model/days"
import { visibleItems, type MarkColor, type Marks } from "../model/marks"
import type { MessageID, Model } from "../model/types"
import { MIN_SLOTS, windowItems, type Gap } from "../model/window"

/** A compaction, drawn in the column after the message before it. */
export type Compacted = { id: string; status: "running" | "completed"; reason: "auto" | "manual"; created: number }

export type GridCell = (
  | { kind: "waypoint"; id: MessageID; number: number; label: string; color?: MarkColor; dim: boolean }
  | { kind: "pending"; id: MessageID; label: string }
  | { kind: "gap"; id: Gap["id"]; from: number; to: number; target: number; hides: Gap["hides"]; label: string }
) & { after?: Compacted }

export type GridLine = { kind: "cells"; cells: GridCell[] } | { kind: "day"; created: number }

/** Cells in a row, slots of the window, and the rows the grid may take under its header, when known. */
export interface GridLayout {
  perRow: number
  slots: number
  rows?: number
}

/** A whole number of columns or rows; anything else is 0. */
const whole = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0)

/** The digits of the largest number, two at least. */
const digits = (count: number) => String(Math.max(whole(count), 99)).length

/** Columns of one cell: the number right-aligned, with one at each side for its mark's colour. 1000 messages or more widen every cell. */
export function cellWidth(count: number): number {
  return digits(count) + 2
}

/**
 * How many cells fit in a row of the slot's `width` columns, and how many slots the window gets
 * from its `height` rows: all but the header and one spare row. Never fewer than `MIN_SLOTS`,
 * even when the sidebar is too small for them; the rows then run past its bottom, never its side.
 */
export function gridLayout(width: number, height: number, count: number): Required<GridLayout> {
  const perRow = Math.max(1, Math.floor(whole(width) / (cellWidth(count) + 1)))
  const rows = Math.max(0, whole(height) - 2)
  return { perRow, slots: Math.max(MIN_SLOTS, perRow * rows), rows }
}

/** `text` right-aligned in a cell of `width` columns. */
const label = (text: string, width: number) => ` ${text.padStart(width - 2)} `

/** `mark` as centred as the cell allows, leaning right like the numbers. */
const symbol = (mark: string, width: number) => mark.padStart(Math.ceil((width - 3) / 2) + 2).padEnd(width)

/**
 * The lines of the grid: `visibleItems`, then the window around `focus` (an index among the visible
 * waypoints) with `layout.slots`. Cells fill rows of `layout.perRow`. In a session of several days
 * each day's name goes over its messages, and again after a gap that hides a change of day. A
 * compaction moves nothing: it goes after the cell before it. A gap is one cell, an arrow to the page
 * it hides: `‹` for the messages before, `›` for those after. A pending prompt is one cell `·` without
 * a number. A waypoint is `dim` when `emptyText` says it has no text. The names of the days take rows,
 * so with `layout.rows` the window has fewer slots until everything fits.
 */
export function gridRows(
  model: Model,
  marks: Marks,
  onlyMarked: boolean,
  focus: number,
  layout: GridLayout,
  emptyText: (id: MessageID) => boolean,
): GridLine[] {
  const width = cellWidth(model.count)
  const perRow = Math.max(1, whole(layout.perRow))
  const items = visibleItems(model, marks, onlyMarked)
  const several = withDays(items, dayOf) !== items

  const draw = (slots: number) => {
    const lines: GridLine[] = []
    let row: GridCell[] = []
    let last: GridCell | undefined
    let day: string | number | undefined
    const close = () => {
      if (row.length > 0) lines.push({ kind: "cells", cells: row })
      row = []
    }
    const add = (cell: GridCell) => {
      row.push(cell)
      last = cell
      if (row.length >= perRow) close()
    }
    for (const entry of windowItems(items, focus, slots, marks.marks)) {
      if (entry.kind === "waypoint") {
        if (several && dayOf(entry.created) !== day) {
          close()
          day = dayOf(entry.created)
          lines.push({ kind: "day", created: entry.created })
        }
        const color = marks.marks[entry.id]
        const cell: GridCell = { kind: "waypoint", id: entry.id, number: entry.number, label: label(String(entry.number), width), dim: emptyText(entry.id) }
        if (color !== undefined) cell.color = color
        add(cell)
      } else if (entry.kind === "pending") add({ kind: "pending", id: entry.id, label: symbol("·", width) })
      else if (entry.kind === "gap") add({ ...entry, label: symbol(entry.id === "head" ? "‹" : "›", width) })
      else if (entry.kind === "compaction" && last !== undefined) last.after = { id: entry.id, status: entry.status, reason: entry.reason, created: entry.created }
    }
    close()
    return lines
  }

  let slots = layout.slots
  let lines = draw(slots)
  while (layout.rows !== undefined && lines.length > layout.rows && slots > MIN_SLOTS) {
    slots = Math.max(MIN_SLOTS, slots - perRow)
    lines = draw(slots)
  }
  return lines
}

/** What the grid has a text for, a compaction or a gap, with the line and the column it is on. */
export interface Found {
  item: Compacted | Extract<GridCell, { kind: "gap" }>
  line: number
  column: number
}

/** The compaction or the gap `id`, when the grid shows it. */
export function itemAt(lines: readonly GridLine[], id: string | undefined): Found | undefined {
  if (id === undefined) return undefined
  for (const [index, line] of lines.entries()) {
    if (line.kind !== "cells") continue
    let column = 0
    for (const cell of line.cells) {
      if (cell.kind === "gap" && cell.id === id) return { item: cell, line: index, column }
      column += cell.label.length
      if (cell.after?.id === id) return { item: cell.after, line: index, column }
      column += 1
    }
  }
  return undefined
}

/**
 * Where the text of what the mouse is on goes, over the grid so that nothing moves: the row under it,
 * or over it at the last of the `count` lines, because a taller grid would make the sidebar scroll.
 * `top` counts the header's row. It stays in `width` columns.
 */
export function placeTip(text: string, at: { line: number; column: number }, count: number, width: number): { text: string; top: number; left: number } {
  const short = cut(text, width)
  const shown = widthOf(short) + 2 <= width ? ` ${short} ` : short
  return { text: shown, top: at.line + 1 < count ? at.line + 2 : at.line, left: Math.max(0, Math.min(at.column, whole(width) - widthOf(shown))) }
}

/**
 * The focus the window is drawn around: `focus` when the user moved it (a gap), kept inside the
 * visible waypoints, else the last one, as the strip opens at the end of a session.
 */
export function focusOf(model: Model, marks: Marks, onlyMarked: boolean, focus: number | undefined): number {
  let count = 0
  for (const item of visibleItems(model, marks, onlyMarked)) if (item.kind === "waypoint") count++
  const last = Math.max(0, count - 1)
  if (focus === undefined || !Number.isFinite(focus)) return last
  return Math.max(0, Math.min(last, Math.trunc(focus)))
}

/**
 * Characters a terminal draws two columns wide: Hangul, the CJK ideographs, kana and their
 * punctuation, and the full-width forms (East Asian Width W and F, in the blocks the dictionaries
 * and dates use). Every other character takes one column.
 */
const WIDE = /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{20000}-\u{3fffd}]/u
const columnsOf = (char: string) => (WIDE.test(char) ? 2 : 1)
const widthOf = (text: string) => Array.from(text).reduce((sum, char) => sum + columnsOf(char), 0)
/** The start of `text` that fits in `columns`, cut between characters. */
function fitting(text: string, columns: number): string {
  let out = ""
  let used = 0
  for (const char of text) {
    used += columnsOf(char)
    if (used > columns) break
    out += char
  }
  return out
}

/**
 * `text` in `width` columns, measured as the terminal draws it (`widthOf`), so it never wraps. One too
 * long ends in "…" after the last word that fits, so that no word or time is cut through; without a
 * space there (Chinese, Japanese) it is cut between characters.
 */
export function cut(text: string, width: number): string {
  const columns = whole(width)
  if (widthOf(text) <= columns) return text
  if (columns === 0) return ""
  const kept = fitting(text, Math.max(0, columns - 2))
  const words = kept.length < text.length && !/\s/.test(text[kept.length]!) ? kept.replace(/\S+$/, "") : kept
  const start = (/\S/.test(words) ? words : kept).replace(/[\s·]+$/, "").trimEnd() || kept.trimEnd()
  return start === "" ? "…" : `${start} …`
}

/** Colours the grid uses when the terminal's theme can't give its own: greys readable on dark and light. */
export const FALLBACK_COLOR = { base: "#a8a8a8", muted: "#8a8a8a", faint: "#6e6e6e", warning: "#d7a000" } as const

/**
 * A colour of the terminal's theme, read through `guard`: when the theme or the colour can't be
 * read, `FALLBACK_COLOR[fallback]` and the failure recorded under `tui.grid.color`.
 */
export function themeColor<T, C>(theme: () => T, read: (theme: T) => C | null | undefined, fallback: keyof typeof FALLBACK_COLOR): C | string {
  return guard<C | string>(
    "tui.grid.color",
    () => {
      const color = read(theme())
      if (color === undefined || color === null) throw new TypeError(`no ${fallback} colour`)
      return color
    },
    FALLBACK_COLOR[fallback],
  )
}

/** The screen height taken when the renderer gives none that is usable. */
const SCREEN_ROWS = 24
/** The size assumed until the grid's own box has been laid out: 40 columns, the screen less 4 rows. */
const ASSUMED_WIDTH = 40
const ASSUMED_SPARE_ROWS = 4
/**
 * Rows of the screen below the grid it may not count on: the sidebar's footer (2.6.6: a blank row,
 * the folder, a blank row) less the spare row `gridLayout` keeps. Measured at 160×45 and 160×24.
 */
const FOOTER_ROWS = 2

/**
 * The columns and rows `gridLayout` gets. The grid's own box gives its width and the row it starts
 * on (`top`, 0-based on screen); its height is only its content, so the rows are what is left of the
 * `screen` below `top`, above the sidebar's footer. A top off the screen is clamped to it.
 */
export function gridSize(screen: number, box: { width: number; top: number } | undefined): { width: number; rows: number } {
  const height = whole(screen) > 0 && Number.isFinite(screen) ? whole(screen) : SCREEN_ROWS
  if (box === undefined) return { width: ASSUMED_WIDTH, rows: height - ASSUMED_SPARE_ROWS }
  const top = Math.min(height, whole(box.top))
  return { width: whole(box.width), rows: Math.max(0, height - top - FOOTER_ROWS) }
}

/** A renderable with OpenTUI's lifecycle hook: the only thing `watchBox` touches of it. */
export interface Watched {
  onLifecyclePass: (() => void) | null
}

export interface BoxWatch<Box> {
  /** Starts measuring `box` after every paint; the returned function stops it for good. */
  attach(box: Box): () => void
  /** The box attached last and not detached, to measure on other occasions (a resize). */
  current(): Box | undefined
}

/**
 * Measures the grid's box after each paint. The terminal's native scene (2.6.6) refuses a
 * "layout-changed" listener on a box, and `onSizeChange` misses a box that only moves, so the box's
 * own lifecycle pass, which runs at every paint before its layout, asks `later` for one `measure`
 * after it. Every box has its own liveness: a box hidden and shown again is a new box that measures
 * as the first did, and a detached one is never measured again. Failures are kept as `tui.grid.size`.
 */
export function watchBox<Box extends Watched>(measure: (box: Box) => void, later: (fn: () => void) => void): BoxWatch<Box> {
  let current: Box | undefined
  return {
    attach(box) {
      let alive = true
      let scheduled = false
      const hook = () =>
        guard(
          "tui.grid.size",
          () => {
            if (!alive || scheduled) return
            scheduled = true
            later(() =>
              guard(
                "tui.grid.size",
                () => {
                  scheduled = false
                  if (alive) measure(box)
                },
                undefined,
              ),
            )
          },
          undefined,
        )
      box.onLifecyclePass = hook
      current = box
      return () =>
        guard(
          "tui.grid.size",
          () => {
            alive = false
            if (current === box) current = undefined
            if (box.onLifecyclePass === hook) box.onLifecyclePass = null
          },
          undefined,
        )
    },
    current: () => current,
  }
}
