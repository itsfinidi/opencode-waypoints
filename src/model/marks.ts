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
 * list: a message hidden by a staged revert still exists and keeps its mark. An empty list drops
 * nothing: a session with marks had messages, so it proves too little to lose them for.
 */
export function pruneMarks(marks: Marks, existing: ReadonlySet<MessageID>): Marks {
  if (existing.size === 0) return marks
  const kept = Object.entries(marks.marks).filter(([id]) => existing.has(id))
  if (kept.length === Object.keys(marks.marks).length) return marks
  return { version: 1, marks: Object.fromEntries(kept) }
}

/** The marks of every session, under `markKey(server, sessionID)`. A session with no marks has no entry. */
export interface MarkBook {
  version: 1
  sessions: Record<string, Record<MessageID, MarkColor>>
}

export const EMPTY_BOOK: MarkBook = Object.freeze({ version: 1, sessions: Object.freeze({}) })

const ID = /^[A-Za-z0-9_-]+$/

/**
 * The book key of a session. `server` is the session's own server key (`"local"` for the app's
 * own server), never the slot's `server` prop. Throws on an empty part: the caller guards.
 */
export function markKey(server: string, sessionID: string): string {
  if (!server) throw new Error("markKey: empty server")
  if (!sessionID) throw new Error("markKey: empty session id")
  return `${server}/${sessionID}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isColor(value: unknown): value is MarkColor {
  return (MARK_COLORS as readonly unknown[]).includes(value)
}

/** A stored value as a book: only well-formed keys, ids and colours survive. */
export function readBook(value: unknown): MarkBook {
  if (!isRecord(value) || !isRecord(value.sessions)) return EMPTY_BOOK
  const sessions: [string, Record<MessageID, MarkColor>][] = []
  for (const [key, marks] of Object.entries(value.sessions)) {
    if (!key.includes("/") || !isRecord(marks)) continue
    const kept = Object.entries(marks).filter(
      (entry): entry is [MessageID, MarkColor] => ID.test(entry[0]) && isColor(entry[1]),
    )
    if (kept.length > 0) sessions.push([key, Object.fromEntries(kept)])
  }
  if (sessions.length === 0) return EMPTY_BOOK
  return { version: 1, sessions: Object.fromEntries(sessions) }
}

/** The marks of one session of the book. */
export function marksOf(book: MarkBook, key: string): Marks {
  return { version: 1, marks: Object.prototype.hasOwnProperty.call(book.sessions, key) ? book.sessions[key]! : {} }
}

function sameMarks(a: Record<MessageID, MarkColor>, b: Record<MessageID, MarkColor>): boolean {
  if (a === b) return true
  const ids = Object.keys(a)
  return ids.length === Object.keys(b).length && ids.every((id) => b[id] === a[id])
}

/** The book with one session's marks replaced; an empty session leaves the book. Same object when nothing changes. */
export function withMarks(book: MarkBook, key: string, marks: Marks): MarkBook {
  if (Object.keys(marks.marks).length === 0) return dropSession(book, key)
  if (Object.prototype.hasOwnProperty.call(book.sessions, key) && sameMarks(book.sessions[key]!, marks.marks)) return book
  return { version: 1, sessions: { ...book.sessions, [key]: marks.marks } }
}

/** The book without one session. Same object when it had no marks there. */
export function dropSession(book: MarkBook, key: string): MarkBook {
  if (!Object.prototype.hasOwnProperty.call(book.sessions, key)) return book
  const { [key]: _dropped, ...rest } = book.sessions
  return { version: 1, sessions: rest }
}

/** What the strip shows: everything, or only the marked waypoints. */
export function visibleItems(model: Model, marks: Marks, onlyMarked: boolean): readonly Item[] {
  if (!onlyMarked) return model.items
  return model.items.filter((item) => item.kind === "waypoint" && marks.marks[item.id] !== undefined)
}
