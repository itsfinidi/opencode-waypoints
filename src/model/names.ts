// The names the user gives to marks, kept apart from the colours: a version of the plugin that
// knows no names reads the marks as they are, and a broken name never costs a mark.
import { preview } from "./build"
import { visible } from "./plain"
import type { MessageID } from "./types"

/** Longest name, in code points. */
export const NAME_MAX = 60

/** The names of every session, under `markKey(server, sessionID)`. A session with no names has no entry. */
export interface NameBook {
  version: 1
  sessions: Record<string, Record<MessageID, string>>
}

export const EMPTY_NAMES: NameBook = Object.freeze({ version: 1, sessions: Object.freeze({}) })

const ID = /^[A-Za-z0-9_-]+$/
// The C0 and C1 control characters: a name is one line of plain text.
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g
const has = (record: object, key: string) => Object.prototype.hasOwnProperty.call(record, key)
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)

/** What the user typed as a name: one line, at most `NAME_MAX` code points, cut between two characters. Empty when nothing is left. */
export function cleanName(text: string): string {
  const line = visible(text.replace(CONTROL, " ")).replace(/\s+/g, " ").trim()
  const cut = preview(line, NAME_MAX)
  // `preview` ends what it cut with an ellipsis; a name is stored without one.
  return cut === line ? line : cut.slice(0, -1).trimEnd()
}

/** A stored value as names: only well-formed keys, ids and texts survive. */
export function readNames(value: unknown): NameBook {
  if (!isRecord(value) || !isRecord(value.sessions)) return EMPTY_NAMES
  const sessions: [string, Record<MessageID, string>][] = []
  for (const [key, names] of Object.entries(value.sessions)) {
    if (!key.includes("/") || !isRecord(names)) continue
    const kept: [MessageID, string][] = []
    for (const [id, text] of Object.entries(names)) {
      const name = ID.test(id) && typeof text === "string" ? cleanName(text) : ""
      if (name) kept.push([id, name])
    }
    if (kept.length > 0) sessions.push([key, Object.fromEntries(kept)])
  }
  return sessions.length > 0 ? { version: 1, sessions: Object.fromEntries(sessions) } : EMPTY_NAMES
}

/** The names of one session, by message id. */
export function namesOf(book: NameBook, key: string): Readonly<Record<MessageID, string>> {
  return has(book.sessions, key) ? book.sessions[key]! : {}
}

/** Names, renames or (with no text, or an empty one) removes the name of a message. Same object when nothing changes. */
export function withName(book: NameBook, key: string, id: MessageID, text: string | undefined): NameBook {
  const names = namesOf(book, key)
  const name = cleanName(text ?? "")
  const old = has(names, id) ? names[id]! : ""
  if (name === old) return book
  if (name) return { version: 1, sessions: { ...book.sessions, [key]: { ...names, [id]: name } } }
  return keepNames(book, key, new Set(Object.keys(names).filter((each) => each !== id)))
}

/** Drops the names of messages outside `existing`. Same object when there were none. */
export function keepNames(book: NameBook, key: string, existing: ReadonlySet<MessageID>): NameBook {
  const names = Object.entries(namesOf(book, key))
  const kept = names.filter(([id]) => existing.has(id))
  if (kept.length === names.length) return book
  if (kept.length === 0) return dropNames(book, key)
  return { version: 1, sessions: { ...book.sessions, [key]: Object.fromEntries(kept) } }
}

/** The book without one session. Same object when it had no names there. */
export function dropNames(book: NameBook, key: string): NameBook {
  if (!has(book.sessions, key)) return book
  const { [key]: _dropped, ...rest } = book.sessions
  return { version: 1, sessions: rest }
}
