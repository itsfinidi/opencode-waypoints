import type { Item } from "./types"

/** The most squares and gaps the strip shows for the messages of a session. */
export const MAX_SLOTS = 9
/** The fewest: the first message, a gap, one message, a gap and the last message. */
export const MIN_SLOTS = 5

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
}

export type Entry = Item | Gap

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
 * the same window; stepping through them would look as if nothing moved.
 */
export function clampFocus(count: number, slots: number, focus: number): number {
  const index = whole(focus, 0)
  if (count <= slots) return Math.max(0, Math.min(count - 1, index))
  const { before, after } = shape(slots)
  const low = before + 2
  const high = Math.max(low, count - 3 - after)
  return Math.max(low, Math.min(high, index))
}

/**
 * Cuts a long list the way a table's pagination does: the first message, the last one and
 * the messages around `focus` (an index among the waypoints), with a gap for each hidden
 * run. A gap always hides two messages or more, and the result always fills `slots`.
 *
 * A compaction is kept only between two messages that both show. Pending prompts are kept.
 */
export function windowItems(items: readonly Item[], focus: number, slots: number): readonly Entry[] {
  const numbers: number[] = []
  for (const item of items) if (item.kind === "waypoint") numbers.push(item.number)
  const count = numbers.length
  if (count <= slots) return items

  const { mid, before, after } = shape(slots)
  const start = clampFocus(count, slots, focus) - before
  const end = start + mid - 1
  // The visible run in the middle. At either end it joins the first or the last message.
  const [first, last] = start <= 2 ? [0, slots - 3] : end >= count - 3 ? [count - slots + 2, count - 1] : [start, end]
  const shown = (index: number) => index === 0 || index === count - 1 || (index >= first && index <= last)
  const limit = (index: number) => Math.max(0, Math.min(count - 1, index))

  const entries: Entry[] = []
  let index = 0
  for (const item of items) {
    if (item.kind === "pending") entries.push(item)
    else if (item.kind === "compaction") {
      if ((index === 0 || shown(index - 1)) && (index === count || shown(index))) entries.push(item)
    } else {
      if (shown(index)) entries.push(item)
      else if (index === 1) entries.push({ kind: "gap", id: "head", from: numbers[1]!, to: numbers[first - 1]!, target: limit(first - 1 - after) })
      else if (index === last + 1) entries.push({ kind: "gap", id: "tail", from: numbers[index]!, to: numbers[count - 2]!, target: limit(last + 1 + before) })
      index++
    }
  }
  return entries
}
