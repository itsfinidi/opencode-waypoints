import type { Row } from "./days"
import type { MarkColor } from "./marks"
import type { MessageID } from "./types"

/** The most squares and gaps the strip shows for the messages of a session. */
export const MAX_SLOTS = 9
/** The fewest: the first message, a gap, one message, a gap and the last message. */
export const MIN_SLOTS = 5

/** The most colours a gap keeps of the marked messages it hides. */
const MAX_COLORS = 3

/** What a gap keeps out of sight. */
export interface Hidden {
  /** Day lines and compaction lines that would show if the gap's messages did. */
  days: number
  compactions: number
  /** Marked messages inside the gap, and their distinct colours in order of first appearance, three at most. */
  marked: number
  colors: readonly MarkColor[]
  /** `created` of the first and the last message it hides. */
  first: number
  last: number
}

/** A run of messages the strip does not show. */
export interface Gap {
  kind: "gap"
  /** Before the window or after it. There is never more than one of each. */
  id: "head" | "tail"
  /** The numbers of the first and the last message it hides. */
  from: number
  to: number
  /** The focus that shows the messages next to the ones showing now, on this gap's side. */
  target: number
  /** What goes unseen with its messages. */
  hides: Hidden
}

/** The place of a gap that has nothing left to hide, kept while the user pages: see `windowItems`. */
export interface Blank {
  kind: "blank"
  id: Gap["id"]
}

export type Entry = Row | Gap | Blank

const whole = (value: number, fallback: number) => (Number.isFinite(value) ? Math.trunc(value) : fallback)

/** How many slots fit in `height` px with a square every `pitch` px. */
export function slotsFor(height: number, pitch: number): number {
  const fit = pitch > 0 ? whole(height / pitch, MIN_SLOTS) : MIN_SLOTS
  return Math.max(MIN_SLOTS, Math.min(MAX_SLOTS, fit))
}

/** The messages between the two gaps, and how many of them come before the focus. */
const shape = (slots: number) => {
  const mid = Math.max(1, slots - 4)
  const before = Math.floor((mid - 1) / 2)
  return { mid, before, after: mid - 1 - before }
}

/**
 * The nearest focus that gives a window of its own. Near either end many positions give
 * the same window; stepping through them would look as if nothing moved. `paging` as in `windowItems`.
 */
export function clampFocus(count: number, slots: number, focus: number, paging = false): number {
  const index = whole(focus, 0)
  if (count <= slots) return Math.max(0, Math.min(count - 1, index))
  const { before, after } = shape(slots)
  const edge = paging ? 1 : 2
  const low = before + edge
  const high = Math.max(low, count - 1 - edge - after)
  return Math.max(low, Math.min(high, index))
}

/**
 * Cuts a long list the way a table's pagination does: the first message, the last one and
 * the messages around `focus` (an index among the waypoints), with a gap for each hidden
 * run. A gap always hides two messages or more, and the result always fills `slots`.
 *
 * A compaction or a day is kept only between two messages that both show. Otherwise the gap
 * that holds its hidden neighbour counts it, as it counts the hidden messages that have one
 * of `marks`. Pending prompts are kept.
 *
 * While the user is `paging` the second place and the last but one are always the gaps', so that
 * pressing one again and again never lands on a message: at either end its place is left blank. A
 * gap may then hide a single message.
 */
export function windowItems(items: readonly Row[], focus: number, slots: number, marks?: Readonly<Record<MessageID, MarkColor>>, paging = false): readonly Entry[] {
  const numbers: number[] = []
  const times: number[] = []
  for (const item of items) {
    if (item.kind !== "waypoint") continue
    numbers.push(item.number)
    times.push(item.created)
  }
  const count = numbers.length
  if (count <= slots) return items

  const { mid, before, after } = shape(slots)
  const start = clampFocus(count, slots, focus, paging) - before
  const end = start + mid - 1
  // The visible run in the middle. At either end it joins the first or the last message, unless paging.
  const [first, last] = paging ? [start, end] : start <= 2 ? [0, slots - 3] : end >= count - 3 ? [count - slots + 2, count - 1] : [start, end]
  const shown = (index: number) => index === 0 || index === count - 1 || (index >= first && index <= last)
  const limit = (index: number) => Math.max(0, Math.min(count - 1, index))

  const hiding = (from: number, to: number) => ({ days: 0, compactions: 0, marked: 0, colors: [] as MarkColor[], first: times[from]!, last: times[to]! })
  const head = hiding(1, first - 1)
  const tail = hiding(last + 1, count - 2)
  // The gap a hidden message is in: every message before the visible run, or every one after it.
  const gapOf = (index: number) => (index < first ? head : tail)

  const entries: Entry[] = []
  let index = 0
  for (const item of items) {
    if (item.kind === "pending") entries.push(item)
    else if (item.kind === "waypoint") {
      if (paging && index === count - 1 && last === count - 2) entries.push({ kind: "blank", id: "tail" })
      if (shown(index)) entries.push(item)
      if (paging && index === 0 && first === 1) entries.push({ kind: "blank", id: "head" })
      if (!shown(index)) {
        const hides = gapOf(index)
        if (index === 1) entries.push({ kind: "gap", id: "head", from: numbers[1]!, to: numbers[first - 1]!, target: limit(first - 1 - after), hides })
        else if (index === last + 1) entries.push({ kind: "gap", id: "tail", from: numbers[index]!, to: numbers[count - 2]!, target: limit(last + 1 + before), hides })
        const color = marks?.[item.id]
        if (color !== undefined) {
          hides.marked++
          if (hides.colors.length < MAX_COLORS && !hides.colors.includes(color)) hides.colors.push(color)
        }
      }
      index++
    } else {
      // A line between the message before `index` and the one at it. Of the two, the hidden one, if any.
      const hidden = index > 0 && !shown(index - 1) ? index - 1 : index < count && !shown(index) ? index : -1
      if (hidden < 0) entries.push(item)
      else if (item.kind === "day") gapOf(hidden).days++
      else gapOf(hidden).compactions++
    }
  }
  return entries
}
