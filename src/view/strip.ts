// The strip of numbered squares, as OpenCode 2.6's `ui` nodes. A pure function of its model:
// what to show and what the app does on a press come in, nodes go out. Nothing here keeps
// state, reads the clock or calls the app; the handlers only call `StripActions`.
import type { Day } from "../model/days"
import type { MarkColor, Marks } from "../model/marks"
import type { Item, MessageID } from "../model/types"
import type { Entry, Gap } from "../model/window"
import { isColor, MARK_HEX } from "./colors"
import { compactionHelp, dayHelp, gapHelp, squareHelp, type Texts, type Waypoint } from "./texts"
import type { Ui } from "./ui"

/** Side of a square and the space between two, in points. */
const SQUARE = 22
const SPACE = 4
const RADIUS = 5
/** The dots a gap paints for the colours of the marks it hides. */
const DOTS = 3
/** The keys the strip's list takes while it has the keyboard. */
const LIST_KEYS = ["ArrowUp", "ArrowDown", "Home", "End", "Enter"]
/** An id that may go into a key. Anything else gets the entry's place instead. */
const SAFE = /^[A-Za-z0-9_-]+$/

export interface StripModel {
  /** What to draw, already cut to the window: squares, gaps, day and compaction lines, pending prompts. */
  entries: readonly Entry[]
  /** The message being read. */
  activeID?: MessageID
  /** The square the keyboard is on. The app draws no focus ring, so the strip draws one. */
  cursorID?: MessageID
  marks: Marks
  onlyMarked: boolean
  hasMarks: boolean
  canGoBack: boolean
  /** The session spans more than one day: a gap's help gives its dates. */
  severalDays: boolean
  /** The number of the message a jump is looking for. */
  seeking?: number
}

export interface StripActions {
  jump(id: MessageID): void
  /** A right click on a square, at window coordinates. */
  menu(id: MessageID, x: number, y: number): void
  /** A gap was pressed: show the messages around `target`. */
  page(target: number): void
  back(): void
  filter(): void
  /** The pointer came into the strip or left it. */
  hover(inside: boolean): void
  /** One of the list's keys was pressed while it had the keyboard. */
  key(name: string): void
}

type Node = ReturnType<Ui["box"]>
type Compaction = Extract<Item, { kind: "compaction" }>
type Pending = Extract<Item, { kind: "pending" }>

const keyID = (id: unknown, index: number) => (typeof id === "string" && SAFE.test(id) ? id : `-${index}`)

/** The key of the square for `id`, the entry at `index` of `StripModel.entries`. */
export const squareKey = (id: unknown, index: number) => `sq:${keyID(id, index)}`

/**
 * The strip: `↩` when there is somewhere to go back to, the list, and `★` when the session has
 * marks. `↩` and `★` keep their room when they are not there, so no square moves under the
 * pointer as they come and go.
 */
export function strip(ui: Ui, x: Texts, m: StripModel, a: StripActions): Node {
  const entries: readonly unknown[] = Array.isArray(m.entries) ? m.entries : []
  const stored = m.marks?.marks
  const marks: Record<MessageID, unknown> = typeof stored === "object" && stored !== null ? stored : {}
  const markOf = (id: MessageID): MarkColor | undefined => {
    const value = Object.prototype.hasOwnProperty.call(marks, id) ? marks[id] : undefined
    return isColor(value) ? value : undefined
  }

  const rows: Node[] = []
  // A line takes the space between two squares; two squares in a row keep that space between them.
  let afterSquare = false
  entries.forEach((value, index) => {
    if (typeof value !== "object" || value === null) return
    const entry = value as Entry
    const space = afterSquare ? SPACE : 0
    if (entry.kind === "waypoint") rows.push(square(ui, x, m, a, entry, markOf(entry.id), squareKey(entry.id, index), space))
    else if (entry.kind === "gap") rows.push(gap(ui, x, m, a, entry, keyID(entry.id, index), space))
    else if (entry.kind === "pending") rows.push(pending(ui, x, entry, keyID(entry.id, index), space))
    else if (entry.kind === "day") rows.push(dayLine(ui, x, entry, keyID(entry.id, index)))
    else if (entry.kind === "compaction") rows.push(compactionLine(ui, x, entry, keyID(entry.id, index)))
    else return
    afterSquare = entry.kind !== "day" && entry.kind !== "compaction"
  })

  const list = ui.frame(
    {
      key: "list",
      role: "list",
      label: x.t("rail.label"),
      align: "center",
      focusGroup: true,
      keys: LIST_KEYS,
      onKey: (event) => {
        if (typeof event?.keyName === "string") a.key(event.keyName)
      },
    },
    rows,
  )
  const back = m.canGoBack ? button(ui, "back:on", "↩", x.t("back"), false, () => a.back()) : ui.box({ key: "back:off", w: SQUARE, h: SQUARE })
  const filter = x.t(m.onlyMarked ? "filter.off" : "filter.on")
  const star = m.hasMarks ? button(ui, "star:on", "★", filter, m.onlyMarked, () => a.filter()) : ui.box({ key: "star:off", w: SQUARE, h: SQUARE })
  return ui.col({ key: "strip", align: "center", gap: SPACE, onHover: (event) => a.hover(event?.entered === true) }, [back, list, star])
}

/** A message the user sent: its number, filled with its mark's colour if it has one. */
function square(ui: Ui, x: Texts, m: StripModel, a: StripActions, item: Waypoint, mark: MarkColor | undefined, key: string, space: number): Node {
  const active = m.activeID === item.id
  const seeking = m.seeking === item.number
  // The fills: a mark's colour, the selected fill for the message being read, or the quiet one.
  const look = mark
    ? { fill: ui.hex(MARK_HEX[mark].fill), border: ui.hex(MARK_HEX[mark].fill), hover: ui.hex(MARK_HEX[mark].fill), ...(active ? { outline: "text-strong" as const, outlineWidth: 1.5 } : {}) }
    : active
      ? { selected: true, border: "border-strong" as const, hover: "surface-selected" as const }
      : { fill: "surface-1" as const, border: "border-base" as const, hover: "surface-hover" as const }
  const ink = mark ? ui.hex(MARK_HEX[mark].text) : active ? ("text-strong" as const) : ("text-muted" as const)
  return ui.frame(
    {
      key,
      w: SQUARE,
      h: SQUARE,
      ...(space ? { mt: space } : {}),
      radius: RADIUS,
      center: true,
      role: "button",
      focusable: true,
      label: x.t("square.label", { number: x.number(item.number) }),
      help: seeking ? x.t("jump.seeking", { number: x.number(item.number) }) : squareHelp(x, item),
      helpSide: "left",
      ...look,
      // The keyboard's own ring, in the app's focus colour, over any other.
      ...(m.cursorID === item.id ? { outline: "border-focus" as const, outlineWidth: 2 } : {}),
      ...(seeking ? { loop: "blink:0.9:0.4" } : {}),
      onPress: () => a.jump(item.id),
      onContextMenu: (event) => a.menu(item.id, event?.x ?? 0, event?.y ?? 0),
    },
    [ui.text(String(item.number), { size: 10, weight: "semibold", tabular: true, color: ink })],
  )
}

/** A run of hidden messages: "…", or a dot for each colour marked in it, with a line for a day or a compaction it hides. */
function gap(ui: Ui, x: Texts, m: StripModel, a: StripActions, item: Gap, id: string, space: number): Node {
  const hides = item.hides
  const colors = (Array.isArray(hides.colors) ? hides.colors : []).filter(isColor).slice(0, DOTS)
  const help = gapHelp(x, item, m.severalDays)
  const content =
    colors.length > 0
      ? // They fill from the first dot and the last colour repeats, so there are always three.
        ui.row({ gap: 2 }, Array.from({ length: DOTS }, (_, dot) => ui.box({ w: 3, h: 3, radius: 1.5, fill: ui.hex(MARK_HEX[colors[Math.min(dot, colors.length - 1)]!].fill) })))
      : ui.text("…", { size: 12 })
  return ui.frame(
    {
      key: `gap:${id}`,
      w: SQUARE,
      h: SQUARE,
      ...(space ? { mt: space } : {}),
      radius: RADIUS,
      center: true,
      role: "button",
      color: "text-muted",
      hover: "surface-hover",
      label: help,
      help,
      helpSide: "left",
      onPress: () => a.page(item.target),
    },
    [
      content,
      // Drawn inside the gap so it keeps its size: the day line above the dots, the compaction line below.
      ...(hides.days > 0 ? [ui.box({ pin: { top: 2, left: 5 } }, [dotted(ui, SQUARE - 10)])] : []),
      ...(hides.compactions > 0 ? [ui.box({ pin: { bottom: 2, left: 6 }, w: SQUARE - 12, h: 2, radius: 1, fill: "border-strong" })] : []),
    ],
  )
}

/** A prompt still in the inbox: a quiet square with no number that does nothing. */
function pending(ui: Ui, x: Texts, item: Pending, id: string, space: number): Node {
  const help = x.t(item.delivery === "steer" ? "square.pending.steer" : "square.pending.queue")
  return ui.box(
    { key: `sq:${id}`, w: SQUARE, h: SQUARE, ...(space ? { mt: space } : {}), radius: RADIUS, center: true, border: "border-weak", opacity: 0.6, label: help, help, helpSide: "left" },
    [ui.text("…", { size: 12, color: "text-weak" })],
  )
}

/** The start of a new day, in the space between two squares, with its date in the help. */
function dayLine(ui: Ui, x: Texts, item: Day, id: string): Node {
  const help = dayHelp(x, item)
  return ui.box({ key: `day:${id}`, w: SQUARE, h: SPACE, center: true, label: help, help, helpSide: "left" }, [dotted(ui, SQUARE)])
}

/** A compaction between the two squares where it happened; dimmed while it runs. */
function compactionLine(ui: Ui, x: Texts, item: Compaction, id: string): Node {
  const help = compactionHelp(x, item)
  return ui.box(
    { key: `cmp:${id}`, w: SQUARE, h: SPACE, center: true, ...(item.status === "running" ? { opacity: 0.4 } : {}), label: help, help, helpSide: "left" },
    [ui.box({ w: SQUARE - 6, h: 2, radius: 1, fill: "border-strong" })],
  )
}

/** `↩` or `★`: a square of its own that is not a message. */
function button(ui: Ui, key: string, glyph: string, help: string, pressed: boolean, press: () => void): Node {
  const ink = pressed ? ("text-strong" as const) : ("text-muted" as const)
  return ui.frame(
    { key, w: SQUARE, h: SQUARE, radius: RADIUS, center: true, role: "button", focusable: true, fill: "surface-1", border: pressed ? "text-strong" : "border-base", hover: "surface-hover", label: help, help, helpSide: "left", onPress: press },
    [ui.text(glyph, { size: 12, color: ink })],
  )
}

/** A dotted line `width` points long: 1 pt dots 1 pt apart. The app has no dotted border. */
function dotted(ui: Ui, width: number): Node {
  return ui.row({ gap: 1 }, Array.from({ length: Math.ceil(width / 2) }, () => ui.box({ w: 1, h: 1, fill: "text-muted" })))
}
