import type { Item, MessageID, Model } from "./types"

export const MARK_COLORS = ["red", "orange", "green", "blue", "purple"] as const
export type MarkColor = (typeof MARK_COLORS)[number]

/** The marks of one session. They follow the message, not its number. */
export interface Marks {
  version: 1
  marks: Record<MessageID, MarkColor>
}

/** Marks, changes or (with no colour) removes the mark of a message. Same object when nothing changes. */
export function setMark(marks: Marks, id: MessageID, color: MarkColor | undefined): Marks {
  if (marks.marks[id] === color) return marks
  const next = { ...marks.marks }
  if (color) next[id] = color
  else delete next[id]
  return { version: 1, marks: next }
}

/**
 * Drops the marks of messages that no longer exist. Call it only with the ids of a complete
 * list: a message hidden by a staged revert still exists and keeps its mark.
 */
export function pruneMarks(marks: Marks, existing: ReadonlySet<MessageID>): Marks {
  const kept = Object.entries(marks.marks).filter(([id]) => existing.has(id))
  if (kept.length === Object.keys(marks.marks).length) return marks
  return { version: 1, marks: Object.fromEntries(kept) }
}

/** What the strip shows: everything, or only the marked waypoints. */
export function visibleItems(model: Model, marks: Marks, onlyMarked: boolean): readonly Item[] {
  if (!onlyMarked) return model.items
  return model.items.filter((item) => item.kind === "waypoint" && marks.marks[item.id] !== undefined)
}
