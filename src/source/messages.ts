import { preview } from "../model/build"
import type { CompactionInput, MessageID, PendingInput, UserInput } from "../model/types"

/** The most the server returns in one page. */
export const PAGE_LIMIT = 200
/** A session with more pages than this is treated as a failure rather than walked forever. */
export const MAX_PAGES = 100

export interface ListInput {
  sessionID: string
  type: "user" | "compaction"
  limit: number
  cursor?: string
}

/** The part of a session's client that lists messages. */
export interface MessageLister {
  list(input: ListInput, options?: { signal?: AbortSignal }): Promise<{ data: readonly unknown[]; cursor?: { next?: string } }>
}

// An id goes into a CSS selector and a link, so only plain ids are accepted anywhere.
const SAFE_ID = /^[A-Za-z0-9_-]+$/

type Shape = Record<string, unknown>
const shape = (value: unknown): Shape | undefined => (typeof value === "object" && value !== null ? (value as Shape) : undefined)
const safeID = (value: unknown): string | undefined => (typeof value === "string" && SAFE_ID.test(value) ? value : undefined)
const created = (message: Shape): number | undefined => {
  const time = shape(message.time)?.created
  return typeof time === "number" && Number.isFinite(time) ? time : undefined
}

/**
 * Every message of one type in a session, oldest first.
 *
 * The server pages from the newest message back and its cursor carries the order, so no
 * `order` is sent. It never returns part of the list: a repeated cursor, too many pages
 * or an aborted signal rejects.
 */
export async function fetchAll(lister: MessageLister, sessionID: string, type: ListInput["type"], signal: AbortSignal): Promise<readonly unknown[]> {
  const newestFirst: unknown[] = []
  const cursors = new Set<string>()
  let cursor: string | undefined
  for (let page = 0; page < MAX_PAGES; page++) {
    signal.throwIfAborted()
    const input: ListInput = cursor === undefined ? { sessionID, type, limit: PAGE_LIMIT } : { sessionID, type, limit: PAGE_LIMIT, cursor }
    const result = await lister.list(input, { signal })
    signal.throwIfAborted()
    if (result.data.length === 0) return oldestFirst(newestFirst)
    newestFirst.push(...result.data)
    const next = result.cursor?.next
    if (next === undefined) return oldestFirst(newestFirst)
    if (cursors.has(next)) throw new Error("The server repeated a message cursor; the list would be incomplete")
    cursors.add(next)
    cursor = next
  }
  throw new Error(`The session has more than ${MAX_PAGES} pages of messages`)
}

function oldestFirst(newestFirst: readonly unknown[]): readonly unknown[] {
  const seen = new Set<unknown>()
  return newestFirst.toReversed().filter((message) => {
    const id = shape(message)?.id
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}

/** A user message as Waypoints reads it, or nothing for any other message or an unusable one. */
export function toUserInput(message: unknown): UserInput | undefined {
  const value = shape(message)
  if (!value || value.type !== "user") return undefined
  const id = safeID(value.id)
  const time = created(value)
  if (id === undefined || time === undefined) return undefined
  const metadata = shape(value.metadata)
  const files = (Array.isArray(value.files) ? value.files.length : 0) + (Array.isArray(metadata?.attachments) ? metadata.attachments.length : 0)
  const input: UserInput = { id, created: time, text: typeof value.text === "string" ? value.text : "", files }
  if (typeof metadata?.displayText === "string") input.displayText = metadata.displayText
  return input
}

export function toCompactionInput(message: unknown): CompactionInput | undefined {
  const value = shape(message)
  if (!value || value.type !== "compaction") return undefined
  const id = safeID(value.id)
  const time = created(value)
  const { status, reason } = value
  if (id === undefined || time === undefined) return undefined
  if (status !== "running" && status !== "completed" && status !== "failed") return undefined
  if (reason !== "auto" && reason !== "manual") return undefined
  return { id, created: time, status, reason }
}

/** A user's prompt that is still in the session's inbox. */
export function toPendingInput(item: unknown): PendingInput | undefined {
  const value = shape(item)
  if (!value || value.type !== "user") return undefined
  const id = safeID(value.id)
  if (id === undefined) return undefined
  const text = shape(value.payload)?.text
  return { id, delivery: value.delivery === "queue" ? "queue" : "steer", text: typeof text === "string" ? text : "" }
}

/**
 * Joins a complete list fetched earlier with what the app has loaded now: fetched items
 * that are not loaded, in their order, then the loaded ones in the app's order. The app
 * loads the newest end of the transcript, and a prompt only moves while it is pending.
 */
export function mergeOrder<T extends { id: string }>(fetched: readonly T[], live: readonly T[]): readonly T[] {
  const loaded = new Set(live.map((item) => item.id))
  return [...fetched.filter((item) => !loaded.has(item.id)), ...live]
}

/**
 * The start of the reply to a user's message, from the messages the app has loaded:
 * the first text of the first assistant message before the user's next message.
 */
export function replyStart(live: readonly unknown[], id: MessageID): string | undefined {
  const start = live.findIndex((message) => shape(message)?.id === id)
  if (start < 0) return undefined
  for (const message of live.slice(start + 1)) {
    const value = shape(message)
    if (!value || value.type === "user") return undefined
    if (value.type !== "assistant" || !Array.isArray(value.content)) continue
    for (const part of value.content) {
      const piece = shape(part)
      if (piece?.type === "text" && typeof piece.text === "string" && piece.text.trim()) return preview(piece.text)
    }
  }
  return undefined
}
