// The strip of numbered squares, as OpenCode 2.6's `ui` nodes. A pure function of its model:
// what to show and what the app does on a press come in, nodes go out. Nothing here keeps
// state, reads the clock or calls the app; the handlers only call `StripActions`.
import { formatTime } from "../dates"
import type { Day } from "../model/days"
import type { MarkColor, Marks } from "../model/marks"
import type { Item, MessageID } from "../model/types"
import type { Entry, Gap } from "../model/window"
import { isColor, MARK_HEX } from "./colors"
import { compactionHelp, dayHelp, gapHelp, squareHelp, type Texts, type Waypoint } from "./texts"
import type { Ui } from "./ui"

/** How the strip looks where it is drawn. */
export interface Look {
  /** Side of a square, in points. */
  square: number
  /** A column, oldest message at the top, or a row, oldest first. */
  direction: "col" | "row"
  /** The side its cards and helps open to: away from the edge it is next to. */
  opens: "left" | "bottom"
  /** The space between two squares, in points. */
  space: number
  /** What a day or compaction line takes, in place of that space. */
  line: number
  /** Side of `↩` and `★`, and the space between them and the list. */
  end: number
  apart: number
  /**
   * The messages are one piece, with this room at both ends, its border and all: only a square that says something has a
   * box of its own, and `↩` and `★` are bare icons. Without it every square and button has its box.
   */
  piece?: number
  /** Size of the number `n` in its square. */
  digits(n: number): number
}
/** In its own column at the window's edge. */
export const EDGE: Look = { square: 22, direction: "col", opens: "left", space: 4, line: 12, end: 22, apart: 4, digits: () => 10 }
/** In the session's header. A line fits in the space between two squares, so the row is as long with it. */
export const HEADER: Look = { square: 22, direction: "row", opens: "bottom", space: 10, line: 10, end: 24, apart: 6, piece: 5, digits: (n) => (n < 100 ? 11 : n < 1000 ? 10 : 8) }
/** Height of the piece: that of the header's own buttons. */
export const PIECE = 28
const RADIUS = 5
/** How the square of a message just sent comes in. */
const ENTER = "fade slide-up spring:0.4"
/** The dots a gap paints for the colours of the marks it hides. */
const DOTS = 3
/** The keys the strip's list takes while it has the keyboard. */
const LIST_KEYS = ["ArrowUp", "ArrowDown", "Home", "End", "Enter"]
const ROW_KEYS = [...LIST_KEYS, "ArrowLeft", "ArrowRight"]
/** An id that may go into a key. Anything else gets the entry's place instead. */
const SAFE = /^[A-Za-z0-9_-]+$/

export interface StripModel {
  /** What to draw, already cut to the window: squares, gaps, day and compaction lines, pending prompts. */
  entries: readonly Entry[]
  /** What is open beside the strip: the card of a square, by its message, or the text of a gap or a line, by its key (`tipKey`). */
  preview?: { id: string; reply: string | undefined }
  /** The message being read. */
  activeID?: MessageID
  /** The square the keyboard is on. The app draws no focus ring, so the strip draws one. */
  cursorID?: MessageID
  marks: Marks
  /** The names of marks, by message. One whose message has no mark is not shown. */
  names?: Readonly<Record<MessageID, string>>
  /** The compactions with something marked before them: their lines have a menu. */
  recalls?: ReadonlySet<MessageID>
  onlyMarked: boolean
  hasMarks: boolean
  canGoBack: boolean
  /** The session spans more than one day: a gap's help gives its dates. */
  severalDays: boolean
  /** The number of the message a jump is looking for. */
  seeking?: number
  /** Messages just sent: their squares come in animated, and the rest make room smoothly. */
  arriving?: readonly MessageID[]
}

export interface StripActions {
  jump(id: MessageID): void
  /** A right click on a square, at window coordinates. */
  menu(id: MessageID, x: number, y: number): void
  /** A right click on the line of a compaction in `recalls`, at window coordinates. */
  lineMenu(id: MessageID, x: number, y: number): void
  /** The gap `id` was pressed: show the messages around `target`. */
  page(target: number, id: Gap["id"]): void
  back(): void
  filter(): void
  /** The pointer came into the strip or left it. */
  hover(inside: boolean): void
  previewHover(id: string, inside: boolean): void
  /** One of the list's keys was pressed while it had the keyboard. */
  key(name: string): void
}

type Node = ReturnType<Ui["box"]>
type Compaction = Extract<Item, { kind: "compaction" }>
type Pending = Extract<Item, { kind: "pending" }>
/** `{ layout: true }` while a square comes in, so every row slides to its place; nothing otherwise. */
type Move = { layout?: true }

const keyID = (id: unknown, index: number) => (typeof id === "string" && SAFE.test(id) ? id : `-${index}`)

/** The key of the square for `id`, the entry at `index` of `StripModel.entries`. */
export const squareKey = (id: unknown, index: number) => `sq:${keyID(id, index)}`

/** The key of a gap or a line, the entry at `index`, which is also what `previewHover` calls it; nothing for the rest. */
export function tipKey(entry: Entry, index: number): string | undefined {
  const name = { gap: "gap", day: "day", compaction: "cmp", waypoint: undefined, pending: undefined }[entry.kind]
  return name && `${name}:${keyID(entry.id, index)}`
}

/**
 * The strip: `↩` when there is somewhere to go back to, the list, and `★` when the session has
 * marks. `↩` and `★` keep their room when they are not there, so no square moves under the
 * pointer as they come and go.
 */
export function strip(ui: Ui, x: Texts, m: StripModel, a: StripActions, look: Look = EDGE): Node {
  const entries: readonly unknown[] = Array.isArray(m.entries) ? m.entries : []
  const stored = m.marks?.marks
  const marks: Record<MessageID, unknown> = typeof stored === "object" && stored !== null ? stored : {}
  const markOf = (id: MessageID): MarkColor | undefined => {
    const value = Object.prototype.hasOwnProperty.call(marks, id) ? marks[id] : undefined
    return isColor(value) ? value : undefined
  }

  const nameOf = (id: MessageID): string | undefined => {
    const value: unknown = m.names && Object.prototype.hasOwnProperty.call(m.names, id) ? m.names[id] : undefined
    return typeof value === "string" && value !== "" && markOf(id) ? value : undefined
  }

  const arriving = new Set<unknown>(Array.isArray(m.arriving) ? m.arriving : [])
  // While a square comes in, the others slide to their new places instead of jumping.
  const move: Move = arriving.size > 0 ? { layout: true } : {}
  const rows: Node[] = []
  // A line takes the space between two squares; two squares in a row keep that space between them.
  let afterSquare = false
  entries.forEach((value, index) => {
    if (typeof value !== "object" || value === null) return
    const entry = value as Entry
    const space = afterSquare ? look.space : 0
    if (entry.kind === "waypoint") rows.push(square(ui, x, look, m, a, entry, markOf(entry.id), nameOf(entry.id), squareKey(entry.id, index), space, move, arriving.has(entry.id)))
    else if (entry.kind === "gap") rows.push(gap(ui, x, look, m, a, entry, tipKey(entry, index)!, space, move))
    else if (entry.kind === "pending") rows.push(pending(ui, x, look, entry, keyID(entry.id, index), space, move))
    else if (entry.kind === "day") rows.push(dayLine(ui, x, look, m, a, entry, tipKey(entry, index)!, move))
    else if (entry.kind === "compaction") rows.push(compactionLine(ui, x, look, m, a, entry, tipKey(entry, index)!, move))
    else return
    afterSquare = entry.kind !== "day" && entry.kind !== "compaction"
  })

  const list = ui.frame(
    {
      key: "list",
      role: "list",
      direction: look.direction,
      label: x.t("rail.label"),
      align: "center",
      focusGroup: true,
      ...(look.piece === undefined ? {} : { h: PIECE, px: look.piece - 1, radius: 8, fill: "surface-1" as const, border: "border-base" as const }),
      keys: look.direction === "row" ? ROW_KEYS : LIST_KEYS,
      onKey: (event) => {
        if (typeof event?.keyName === "string") a.key(event.keyName)
      },
      // The strip is centred in its column and grows with a new square: the list, ↩ and ★ slide too.
      ...move,
    },
    rows,
  )
  const back = m.canGoBack ? button(ui, look, "back:on", "↩", x.t("back"), false, () => a.back(), move) : ui.box({ key: "back:off", w: look.end, h: look.end, ...move })
  const filter = x.t(m.onlyMarked ? "filter.off" : "filter.on")
  const star = m.hasMarks ? button(ui, look, "star:on", "★", filter, m.onlyMarked, () => a.filter(), move) : ui.box({ key: "star:off", w: look.end, h: look.end, ...move })
  return ui[look.direction]({ key: "strip", align: "center", gap: look.apart, onHover: (event) => a.hover(event?.entered === true) }, [back, list, star])
}

/**
 * The points the strip takes along its direction for these entries: `↩` and `★` with the space around the
 * list, each square, gap or pending prompt with the space after the one before it, and each line.
 */
export function stripLength(entries: readonly unknown[], look: Look = EDGE): number {
  let length = 2 * (look.end + look.apart + (look.piece ?? 0))
  let afterSquare = false
  for (const value of Array.isArray(entries) ? entries : []) {
    const kind = typeof value === "object" && value !== null ? (value as { kind?: unknown }).kind : undefined
    if (kind === "waypoint" || kind === "gap" || kind === "pending") {
      length += (afterSquare ? look.space : 0) + look.square
      afterSquare = true
    } else if (kind === "day" || kind === "compaction") {
      length += look.line
      afterSquare = false
    }
  }
  return length
}

/** The app positions and dismisses the card. Only the text nodes see message content. */
function previewCard(ui: Ui, x: Texts, item: Waypoint, reply: string | undefined, named: { mark: MarkColor; name: string } | undefined): Node {
  const width = 320
  const line = { w: width, size: 13, lineHeight: 18, wrap: true, dir: "auto" as const }
  const label = { size: 12, weight: "semibold" as const }
  const time = formatTime(x.date, item.created, x.now())
  const parts = [
    ...(named ? [nameRow(ui, named.mark, named.name, width)] : []),
    ui.row({ gap: 8, align: "center" }, [
      ui.text(`${x.t("preview.user")} · #${x.number(item.number)}`, { ...label, color: "status-info" }),
      ...(time ? [ui.text(time, { size: 11, tabular: true, color: "text-muted" })] : []),
    ]),
  ]
  if (item.preview) parts.push(ui.text(item.preview, { ...line, weight: "medium", color: "text-strong", maxLines: 3 }))
  if (item.files > 0) parts.push(ui.text(x.t("preview.attachments", { count: item.files }), { size: 12, color: "text-muted" }))
  if (reply) {
    parts.push(
      ui.box({ w: width, h: 1, mt: 4, mb: 4, fill: "border-base" }),
      ui.text(x.t("preview.reply"), { ...label, color: "status-success" }),
      ui.text(reply, { ...line, maxLines: 4, color: "text-base" }),
    )
  }
  return ui.col({ gap: 5, pad: 5 }, parts)
}

/** The name of a mark, on a faint band of the mark's colour, at the top of the card. */
function nameRow(ui: Ui, mark: MarkColor, name: string, width: number): Node {
  const { fill } = MARK_HEX[mark]
  return ui.row({ w: width, px: 8, py: 5, mb: 4, gap: 8, align: "center", radius: RADIUS, fill: ui.hex(`${fill}2e`) }, [
    ui.box({ w: 8, h: 8, radius: 4, fill: ui.hex(fill) }),
    ui.text(name, { w: width - 32, size: 13, lineHeight: 18, wrap: true, dir: "auto", weight: "semibold", color: "text-strong", maxLines: 2 }),
  ])
}

/**
 * `content` beside a part of the strip that takes `size` points along it, open while there is some. Every part draws
 * its own, closed too: the app never opens again one that Escape or a change of session closed until
 * it is drawn closed. It hangs from a point at the part's side, with nothing for the pointer, so only
 * the part opens it. Nothing when the app has no such component.
 */
function beside(ui: Ui, look: Look, size: number, key: string, content: Node | undefined): Node | undefined {
  if (!ui.tooltip) return undefined
  return ui.box({ pin: { [look.direction === "row" ? "left" : "top"]: size / 2, [look.opens]: 0 }, w: 0, h: 0 }, [
    ui.tooltip({ key, side: look.opens, gap: 10, open: content !== undefined }, [ui.box({ w: 0, h: 0 }), content ?? ui.box({})]),
  ])
}

/**
 * The text of a gap or a line, opened like the cards. The app's own help takes half a second, and once
 * a click or Escape closes it, it stays away: it is only for an app without the component.
 */
function explain(ui: Ui, look: Look, size: number, m: StripModel, a: StripActions, key: string, help: string) {
  const tip = beside(ui, look, size, `tip:${key.replace(":", "-")}`, m.preview?.id === key ? ui.text(help, { size: 12, weight: "medium", color: "text-strong" }) : undefined)
  return {
    props: tip ? { label: help, onHover: (event: UiEvent) => a.previewHover(key, event?.entered === true) } : { label: help, help, helpSide: look.opens },
    children: tip ? [tip] : [],
  }
}

/** The space before a square, gap or pending prompt. */
const after = (look: Look, space: number) => (space ? { [look.direction === "row" ? "ml" : "mt"]: space } : {})
/** The box of a line: across the strip, and as long as `line`. */
const lineBox = (look: Look) => (look.direction === "row" ? { w: look.line, h: look.square } : { w: look.square, h: look.line })

/** A message the user sent: its number, filled with its mark's colour if it has one. */
function square(ui: Ui, x: Texts, look: Look, m: StripModel, a: StripActions, item: Waypoint, mark: MarkColor | undefined, name: string | undefined, key: string, space: number, move: Move, arriving: boolean): Node {
  const active = m.activeID === item.id
  const seeking = m.seeking === item.number
  // The fills: a mark's colour, the selected fill for the message being read, or the quiet one.
  const paint = mark
    ? { fill: ui.hex(MARK_HEX[mark].fill), border: ui.hex(MARK_HEX[mark].fill), hover: ui.hex(MARK_HEX[mark].fill), ...(active ? { outline: "text-strong" as const, outlineWidth: 1.5 } : {}) }
    : active
      ? { selected: true, border: "border-strong" as const, hover: "surface-selected" as const }
      : { ...(look.piece === undefined ? { fill: "surface-1" as const, border: "border-base" as const } : {}), hover: "surface-hover" as const }
  const ink = mark ? ui.hex(MARK_HEX[mark].text) : active ? ("text-strong" as const) : ("text-muted" as const)
  const label = x.t(mark ? `square.label.${mark}` : "square.label", { number: x.number(item.number) })
  const number = ui.text(String(item.number), { size: look.digits(item.number), weight: "semibold", tabular: true, color: ink })
  // Scrolling redraws the strip frequently: only the card under the pointer is built.
  const preview = m.preview?.id === item.id ? m.preview : undefined
  const tip = seeking ? undefined : beside(ui, look, look.square, `tip:${key.slice(3)}`, preview && previewCard(ui, x, item, preview.reply, mark && name ? { mark, name } : undefined))
  return ui.frame(
    {
      key,
      w: look.square,
      h: look.square,
      ...after(look, space),
      radius: RADIUS,
      center: true,
      role: "button",
      focusable: true,
      // The colour is only painted: the name says it to a screen reader.
      label: name ? x.t("square.named", { square: label, name }) : label,
      ...(tip
        ? { onHover: (event: UiEvent) => a.previewHover(item.id, event?.entered === true) }
        : { help: seeking ? x.t("jump.seeking", { number: x.number(item.number) }) : squareHelp(x, item, name), helpSide: look.opens }),
      ...paint,
      // The keyboard's own ring, in the app's focus colour, over any other.
      ...(m.cursorID === item.id ? { outline: "border-focus" as const, outlineWidth: 2 } : {}),
      ...(seeking ? { loop: "blink:0.9:0.4" } : {}),
      ...move,
      ...(arriving ? { enter: ENTER } : {}),
      onPress: () => a.jump(item.id),
      onContextMenu: (event) => a.menu(item.id, event?.x ?? 0, event?.y ?? 0),
    },
    tip ? [number, tip] : [number],
  )
}

/** The three dots of "…", drawn: the character sits at the foot of its line, not in the middle of the square. */
const ellipsis = (ui: Ui, color: "text-muted" | "text-weak") => ui.row({ gap: 2 }, Array.from({ length: 3 }, () => ui.box({ w: 2, h: 2, radius: 1, fill: color })))

/** A run of hidden messages: three dots, one for each colour marked in it if any, with a line for a day or a compaction it hides. */
function gap(ui: Ui, x: Texts, look: Look, m: StripModel, a: StripActions, item: Gap, key: string, space: number, move: Move): Node {
  const hides = item.hides
  const colors = (Array.isArray(hides.colors) ? hides.colors : []).filter(isColor).slice(0, DOTS)
  const text = explain(ui, look, look.square, m, a, key, gapHelp(x, item, m.severalDays))
  // Never so short that it looks like one more dot.
  const bar = Math.max(8, look.square - 12)
  const content =
    colors.length > 0
      ? // They fill from the first dot and the last colour repeats, so there are always three.
        ui.row({ gap: 2 }, Array.from({ length: DOTS }, (_, dot) => ui.box({ w: 3, h: 3, radius: 1.5, fill: ui.hex(MARK_HEX[colors[Math.min(dot, colors.length - 1)]!].fill) })))
      : ellipsis(ui, "text-muted")
  return ui.frame(
    {
      key,
      w: look.square,
      h: look.square,
      ...after(look, space),
      radius: RADIUS,
      center: true,
      role: "button",
      color: "text-muted",
      hover: "surface-hover",
      ...text.props,
      ...move,
      onPress: () => a.page(item.target, item.id),
    },
    [
      content,
      // Drawn inside the gap so it keeps its size: the day line above the dots, the compaction line below.
      // In a piece they would look like a fault: there only the gap's text says what it hides.
      ...(look.piece === undefined && hides.days > 0 ? [ui.box({ pin: { top: 2, left: 5 } }, [dotted(ui, look.square - 10)])] : []),
      ...(look.piece === undefined && hides.compactions > 0 ? [ui.box({ pin: { bottom: 2, left: (look.square - bar) / 2 }, w: bar, h: 2, radius: 1, fill: "text-muted" })] : []),
      ...text.children,
    ],
  )
}

/** A prompt still in the inbox: a quiet square with no number that does nothing. */
function pending(ui: Ui, x: Texts, look: Look, item: Pending, id: string, space: number, move: Move): Node {
  const help = x.t(item.delivery === "steer" ? "square.pending.steer" : "square.pending.queue")
  return ui.box(
    { key: `sq:${id}`, w: look.square, h: look.square, ...after(look, space), radius: RADIUS, center: true, border: "border-weak", opacity: 0.6, label: help, help, helpSide: look.opens, ...move },
    [ellipsis(ui, "text-weak")],
  )
}

/** The start of a new day, in the space between two squares, with its date in the help. */
function dayLine(ui: Ui, x: Texts, look: Look, m: StripModel, a: StripActions, item: Day, key: string, move: Move): Node {
  const text = explain(ui, look, look.line, m, a, key, dayHelp(x, item))
  return ui.box({ key, ...lineBox(look), center: true, ...text.props, ...move }, [look.piece === undefined ? dotted(ui, look.square) : colon(ui), ...text.children])
}

/** A compaction between the two squares where it happened; dimmed while it runs. A right click opens its menu when it has one. */
function compactionLine(ui: Ui, x: Texts, look: Look, m: StripModel, a: StripActions, item: Compaction, key: string, move: Move): Node {
  const recalls = m.recalls?.has(item.id) === true
  const text = explain(ui, look, look.line, m, a, key, recalls ? `${compactionHelp(x, item)}\n${x.t("remember.hint")}` : compactionHelp(x, item))
  const menu = recalls ? { role: "button" as const, radius: RADIUS, hover: "surface-hover" as const, onContextMenu: (event: UiEvent) => a.lineMenu(item.id, event?.x ?? 0, event?.y ?? 0) } : {}
  return ui[recalls ? "frame" : "box"](
    { key, ...lineBox(look), center: true, ...(item.status === "running" ? { opacity: 0.4 } : {}), ...text.props, ...menu, ...move },
    [ui.box({ ...(look.piece === undefined ? { w: look.square - 4, h: 2, fill: "text-muted" as const } : { w: 2, h: 12, fill: "text-weak" as const }), radius: 1 }), ...text.children],
  )
}

/** `↩` or `★`: a square of its own that is not a message. */
function button(ui: Ui, look: Look, key: string, glyph: string, help: string, pressed: boolean, press: () => void, move: Move): Node {
  const ink = pressed ? ("text-strong" as const) : ("text-muted" as const)
  const paint = look.piece === undefined ? { fill: "surface-1" as const, border: pressed ? ("text-strong" as const) : ("border-base" as const) } : pressed ? { fill: "surface-selected" as const } : {}
  return ui.frame(
    { key, w: look.end, h: look.end, radius: RADIUS, center: true, role: "button", focusable: true, ...paint, hover: "surface-hover", label: help, help, helpSide: look.opens, ...move, onPress: press },
    [ui.text(glyph, { size: look.piece === undefined ? 12 : 14, color: ink })],
  )
}

/** A dotted line `size` points long, across a column: 1 pt dots 1 pt apart. The app has no dotted border. */
function dotted(ui: Ui, size: number): Node {
  return ui.row({ gap: 1 }, Array.from({ length: Math.ceil(size / 2) }, () => ui.box({ w: 1, h: 1, fill: "text-muted" })))
}

/** Two dots, one over the other, as in an hour: the new day in a row of squares. */
function colon(ui: Ui): Node {
  return ui.col({ gap: 4 }, Array.from({ length: 2 }, () => ui.box({ w: 2, h: 2, radius: 1, fill: "text-weak" })))
}
