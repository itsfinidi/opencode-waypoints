// The complete list of a session in the terminal. The terminal's own store holds only the last page
// of messages, so the list is read from its typed client, page by page, through the same
// `fetchAll` and `createFeed` Desktop uses; the session's details and inbox come from its store.
import { guard } from "../guard"
import { readFacts, type SessionFacts } from "../source/facts"
import { createFeed, type Feed } from "../source/feed"
import { PAGE_LIMITS, SAFE_ID, shape, type ListedType, type Request } from "../source/messages"

type Answer = Awaited<ReturnType<Request>>
type Method = (this: unknown, ...args: unknown[]) => unknown

const UNSUPPORTED: Answer = { ok: false, status: 0, error: "unsupported" }
const FAILED: Answer = { ok: false, status: 0, error: "failed" }

/** The only path the adapter understands: the one `fetchAll` makes for one page of the list. */
const LIST_PATH = /^\/api\/session\/([^/?#]+)\/message\?([^#]*)$/
const LIMIT = /^[1-9][0-9]{0,3}$/

/** `object[name]` when it is a function, bound to `object`; nothing otherwise, a throwing getter included. */
function method(object: unknown, name: string): ((...args: unknown[]) => unknown) | undefined {
  try {
    const value = shape(object)
    const fn = value?.[name]
    return typeof fn === "function" ? (...args: unknown[]) => (fn as Method).apply(value, args) : undefined
  } catch {
    return undefined
  }
}

/** `object.name`, or nothing when it cannot be read. */
function field(object: unknown, name: string): unknown {
  try {
    return shape(object)?.[name]
  } catch {
    return undefined
  }
}

const decode = (text: string): string | undefined => {
  try {
    return decodeURIComponent(text)
  } catch {
    return undefined
  }
}

const isListed = (type: string | undefined): type is ListedType => type !== undefined && Object.prototype.hasOwnProperty.call(PAGE_LIMITS, type)

/** One page of the list as `client.message.list` takes it, or nothing for any other path. */
function listInput(path: string): { sessionID: string; type: ListedType; limit: number; cursor?: string } | undefined {
  const match = LIST_PATH.exec(path)
  if (!match) return undefined
  const sessionID = decode(match[1]!)
  if (sessionID === undefined || !SAFE_ID.test(sessionID)) return undefined
  const query = new Map<string, string>()
  for (const pair of match[2]!.split("&")) {
    const at = pair.indexOf("=")
    if (at < 1) return undefined
    const name = pair.slice(0, at)
    const value = decode(pair.slice(at + 1))
    if (value === undefined || query.has(name)) return undefined
    query.set(name, value)
  }
  const { limit, type, cursor } = Object.fromEntries(query) as Record<string, string | undefined>
  if ([...query.keys()].some((name) => name !== "limit" && name !== "type" && name !== "cursor")) return undefined
  if (limit === undefined || !LIMIT.test(limit) || !isListed(type)) return undefined
  // An empty cursor would ask for the first page again: not a page `fetchAll` can fit in.
  if (cursor === "") return undefined
  return { sessionID, type, limit: Number(limit), ...(cursor !== undefined ? { cursor } : {}) }
}

/**
 * A `Request` over the terminal's `client`: it understands only the paths `fetchAll` makes,
 * `/api/session/<id>/message?limit=&type=&cursor=`, and answers them from `client.message.list`
 * as the server would. Never sends `order`: the server refuses it with a cursor. Any other path,
 * or a client without `message.list` (older than 2.6.6), is "unsupported"; a failure of the client
 * is "failed", without its text. Never rejects.
 */
export function createTuiRequest(client: unknown): Request {
  return async (path) => {
    try {
      const list = method(field(client, "message"), "list")
      if (list === undefined) return UNSUPPORTED
      const input = typeof path === "string" ? listInput(path) : undefined
      if (input === undefined) return UNSUPPORTED
      const answer = shape(await list(input))
      return { ok: true, status: 200, json: { data: answer?.data, cursor: answer?.cursor } }
    } catch {
      return FAILED
    }
  }
}

/**
 * The facts of a session from the terminal's store, after syncing the session and its inbox.
 * Undefined when the store lacks what it needs, a sync fails or the session is not there: the
 * feed retries. Never rejects, and never with `SessionGone`: the terminal part never declares a
 * session gone. The 2.6.6 shapes of `SessionInfo` and `SessionInboxInfo` are the server's, read
 * by `readFacts` as they come.
 */
export function createTuiFacts(data: unknown): (sessionID: string) => Promise<SessionFacts | undefined> {
  return async (sessionID) => {
    try {
      if (typeof sessionID !== "string" || !SAFE_ID.test(sessionID)) return undefined
      const session = field(data, "session")
      const pending = field(session, "pending")
      const [get, sync, list, syncPending] = [method(session, "get"), method(session, "sync"), method(pending, "list"), method(pending, "sync")]
      if (!get || !sync || !list || !syncPending) return undefined
      await Promise.all([sync(sessionID), syncPending(sessionID)])
      return readFacts(get(sessionID), list(sessionID))
    } catch {
      return undefined
    }
  }
}

/** `createFeed` over the terminal's client and store, on its own timers. */
export function createTuiFeed(context: { client: unknown; data: unknown }): Feed {
  const request = createTuiRequest(context.client)
  const facts = createTuiFacts(context.data)
  return createFeed({
    request: (path) => request(path),
    facts: (sessionID) => facts(sessionID),
    delay: (seconds, fn) => {
      const timer = setTimeout(() => guard("tui.feed.timer", fn, undefined), seconds * 1000)
      return { cancel: () => clearTimeout(timer) }
    },
    now: () => Date.now(),
  })
}

/**
 * The events (`@opencode/client` 2.6.6, `OpenCodeEvent`) after which the routed session's list
 * or inbox may have changed; each carries `data.sessionID`. The text, reasoning, tool and step
 * stream is not among them. None is ever emitted by what a refresh does: `data.session.sync` and
 * `pending.sync` only read the server, and these events come from a session's writes.
 */
export const REFRESH_EVENTS: ReadonlySet<string> = new Set([
  "session.inbox.enqueued",
  "session.inbox.delivered",
  "session.inbox.cancelled",
  "session.inbox.delivery.changed",
  "session.execution.succeeded",
  "session.compaction.started",
  "session.compaction.ended",
  "session.revert.staged",
  "session.revert.cleared",
  "session.revert.committed",
])

/** Whether `event` is about `sessionID`. Never throws. */
export function eventFor(event: unknown, sessionID: string | undefined): boolean {
  try {
    return sessionID !== undefined && field(field(event, "data"), "sessionID") === sessionID
  } catch {
    return false
  }
}

const session = (context: unknown) => field(field(context, "data"), "session")

/** What the part needs of the terminal, by the name diagnostics shows. */
const NEEDS: readonly (readonly [string, (context: unknown) => boolean])[] = [
  ["client.message.list", (context) => method(field(field(context, "client"), "message"), "list") !== undefined],
  ["data.session.get", (context) => method(session(context), "get") !== undefined],
  ["data.session.sync", (context) => method(session(context), "sync") !== undefined],
  ["data.session.pending", (context) => {
    const pending = field(session(context), "pending")
    return method(pending, "list") !== undefined && method(pending, "sync") !== undefined
  }],
  ["data.on", (context) => method(field(context, "data"), "on") !== undefined],
  ["storage.store", (context) => method(field(context, "storage"), "store") !== undefined],
  ["ui.slot", (context) => method(field(context, "ui"), "slot") !== undefined],
  ["keymap.layer", (context) => method(field(context, "keymap"), "layer") !== undefined],
  // A jump dispatches only into the input mode it started in (jump.ts).
  ["keymap.mode", (context) => method(field(field(context, "keymap"), "mode"), "current") !== undefined],
]

/** The names of what the part needs and this terminal lacks; empty means the part can run. Never throws. */
export function missingApi(context: unknown): string[] {
  return NEEDS.filter(([, has]) => !has(context)).map(([name]) => name)
}
