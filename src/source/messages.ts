import type { CompactionInput, MessageID, PendingInput, UserInput } from "../model/types"

/** The messages Waypoints reads. Never `assistant`: a session's replies can weigh tens of megabytes. */
export type ListedType = "user" | "compaction"
/** What Waypoints keeps of each message it reads. */
type Listed = { user: UserInput; compaction: CompactionInput }

/**
 * Messages per page (the server refuses more than 200). A question can carry a pasted image inline,
 * hundreds of kilobytes: 20 of them stay far below the memory the app lets a plugin hold.
 */
export const PAGE_LIMITS: Readonly<Record<ListedType, number>> = { user: 20, compaction: 200 }
/** A list longer than this is treated as a failure rather than walked forever. */
export const MAX_MESSAGES = 20_000
/** The most pages of `type` walked before the list counts as too long. */
export const maxPages = (type: ListedType) => Math.ceil(MAX_MESSAGES / PAGE_LIMITS[type])

/** A GET to the session's own server, answered the way `Server.RequestAsync` answers. */
export type Request = (path: string) => Promise<{ ok: boolean; status: number; json?: unknown; error?: string }>
type Response = Awaited<ReturnType<Request>>

/** The server answered that the session does not exist (any more). */
export class SessionGone extends Error {
  constructor(readonly sessionID: string) {
    super(`The session ${sessionID} is not on its server`)
    this.name = "SessionGone"
  }
}

/**
 * Why a session could not be read, as `diagnose` shows it: a fixed word, never a server's text.
 * `list`: a page of the message list failed. `pages`: the pages did not fit together (a repeated
 * cursor, a cursor that is not text, an empty page with a cursor). `shape`: an answer was not
 * what the server sends. `facts`: the session's details or its inbox failed. `too-many`: more
 * than `MAX_PAGES` pages. `other`: anything else.
 */
export type FailureCause = "list" | "pages" | "shape" | "facts" | "too-many" | "missing" | "other"

/** Reading a session failed for `kind`. */
export class SourceFailure extends Error {
  constructor(
    readonly kind: FailureCause,
    message: string,
  ) {
    super(message)
    this.name = "SourceFailure"
  }
}

/** The caller stopped wanting the list before it was complete. */
export class Cancelled extends Error {
  constructor() {
    super("Cancelled")
    this.name = "Cancelled"
  }
}

/**
 * Whether the answer to `GET /api/session/<sessionID>` says "no such session". Only that request
 * may prove a session gone: a 404 of the message list or the inbox can come from a renamed or
 * missing route. `Server.RequestAsync` never returns status 404: it gives status 0 and an error
 * that ends with the server's own text, `Session not found: <id>: http status: 404` (OpenCode
 * Desktop 2.6.1). Only that answer, for that exact id, proves the session gone; any other
 * answer, a bare status 404 included, or another session's not-found, is a failure.
 */
export function isGone(response: Response, sessionID: string): boolean {
  return !response.ok && response.status === 0 && (response.error ?? "").endsWith(`: Session not found: ${sessionID}: http status: 404`)
}

// An id goes into a link and a key, so only plain ids are accepted anywhere.
export const SAFE_ID = /^[A-Za-z0-9_-]+$/

type Shape = Record<string, unknown>
export const shape = (value: unknown): Shape | undefined => (typeof value === "object" && value !== null ? (value as Shape) : undefined)
export const safeID = (value: unknown): string | undefined => (typeof value === "string" && SAFE_ID.test(value) ? value : undefined)
const created = (message: Shape): number | undefined => {
  const time = shape(message.time)?.created
  return typeof time === "number" && Number.isFinite(time) ? time : undefined
}

/**
 * Every message of one `type` of a session, oldest first, from `GET /api/session/<id>/message?type=`,
 * as Waypoints reads it (`toUserInput`, `toCompactionInput`): of each page only that is kept. A
 * question it cannot read makes the whole list fail (`shape`); such a compaction is only left out.
 *
 * The server pages from the newest message back and its cursor carries the order. It never
 * returns part of the list: a failed page, an empty page with a cursor, a repeated cursor or too
 * many pages rejects, and `cancelled()` rejects with `Cancelled`. A 404 is a failure like any other: only the session's
 * details may say it is gone (`isGone`).
 */
export async function fetchAll<K extends ListedType>(request: Request, sessionID: string, cancelled: () => boolean, type: K): Promise<readonly Listed[K][]> {
  const base = `/api/session/${encodeURIComponent(sessionID)}/message?limit=${PAGE_LIMITS[type]}&type=${type}`
  const pick = (type === "user" ? toUserInput : toCompactionInput) as (message: unknown) => Listed[K] | undefined
  const keep = (data: readonly unknown[]) => {
    const kept = data.map(pick).filter((item) => item !== undefined)
    // Without one of the questions every number after it would be wrong, and its mark would be taken for a gone one.
    if (type === "user" && kept.length < data.length) throw new SourceFailure("shape", "The message list has a question that cannot be read")
    return kept
  }
  const newestFirst: Listed[K][] = []
  const cursors = new Set<string>()
  let cursor: string | undefined
  for (let page = 0; page < maxPages(type); page++) {
    if (cancelled()) throw new Cancelled()
    const path = cursor === undefined ? base : `${base}&cursor=${encodeURIComponent(cursor)}`
    const response = await request(path)
    if (cancelled()) throw new Cancelled()
    if (!response.ok) throw new SourceFailure("list", `The message list failed: ${response.error ?? `status ${response.status}`}`)
    const body = shape(response.json)
    const data = body?.data
    if (!Array.isArray(data)) throw new SourceFailure("shape", "The message list answered without a list")
    const next = shape(body?.cursor)?.next
    if (next === undefined || next === null) return oldestFirst([...newestFirst, ...keep(data)])
    if (typeof next !== "string") throw new SourceFailure("pages", "The server sent a message cursor that is not text")
    // More pages follow an empty one, or none do while the cursor says so: either way not the whole list.
    if (data.length === 0) throw new SourceFailure("pages", "The server sent an empty page of messages with a cursor to more")
    newestFirst.push(...keep(data))
    if (cursors.has(next)) throw new SourceFailure("pages", "The server repeated a message cursor; the list would be incomplete")
    cursors.add(next)
    cursor = next
  }
  throw new SourceFailure("too-many", `The session has more than ${maxPages(type)} pages (${MAX_MESSAGES} messages) of type ${type}`)
}

function oldestFirst<T extends { id: MessageID }>(newestFirst: readonly T[]): readonly T[] {
  const seen = new Set<MessageID>()
  return newestFirst.toReversed().filter((message) => {
    const id = message.id
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}

/**
 * One of the user's messages, read again from `GET /api/session/<sessionID>/message/<messageID>`
 * only when it is wanted, so no text is kept in memory: what the user typed (`displayText` for a
 * command, not its expansion) and how many attachments it had. Nothing when the answer is not ok
 * (a missing message comes as status 0, not 404), is not a user message, or is another message.
 * It rejects only when `request` does; the caller handles that.
 */
export async function fetchUserText(request: Request, sessionID: string, messageID: MessageID): Promise<{ text: string; files: number } | undefined> {
  const response = await request(`/api/session/${encodeURIComponent(sessionID)}/message/${encodeURIComponent(messageID)}`)
  if (!response.ok) return undefined
  const input = toUserInput(shape(response.json)?.data)
  if (input === undefined || input.id !== messageID) return undefined
  return { text: input.displayText ?? input.text, files: input.files }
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
