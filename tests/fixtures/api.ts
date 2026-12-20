// What OpenCode Desktop 2.6's server answers to the requests Waypoints makes, shaped like the
// responses recorded in the real app (keys, nesting, value types), with sample ids and sample
// text only. Not from a recording: the attachment fields of a user message (`files`,
// `metadata.attachments`); no recorded message had attachments, so a real-app check verifies them.
import type { Request } from "../../src/source/messages"

type Message = { id: string; type: string } & Record<string, unknown>
type Response = Awaited<ReturnType<Request>>

const tokens = () => ({ cache: { read: 0, write: 0 }, input: 10, output: 5, reasoning: 0 })
const model = () => ({ id: "echo", providerID: "mock" })
const SNAPSHOT = "0123456789abcdef0123456789abcdef01234567"

export const user = (id: string, created: number, text = "Sample question", extra: Record<string, unknown> = {}): Message => ({ id, text, time: { created }, type: "user", ...extra })

export const assistant = (id: string, created: number, text = "Sample answer"): Message => ({
  agent: "build",
  content: [{ text, type: "text" }],
  cost: 0,
  finish: "stop",
  id,
  model: model(),
  rawFinish: "stop",
  snapshot: { end: SNAPSHOT, files: [], start: SNAPSHOT },
  time: { completed: created + 4, created, firstToken: created + 2, streamed: created + 3 },
  tokens: tokens(),
  type: "assistant",
})

export const idle = (id: string, created: number): Message => ({ id, outcome: "succeeded", time: { created }, type: "idle" })

export const compaction = (id: string, created: number, status = "completed", reason = "manual", keepID = "msg_sample_keep"): Message => ({
  cost: 0,
  id,
  metadata: { keepID },
  model: model(),
  reason,
  status,
  summary: "Sample summary",
  time: { created },
  tokens: tokens(),
  type: "compaction",
})

/** The instructions note the server adds to a session; not a user message. */
export const system = (id: string, created: number): Message => ({
  description: "Sample description",
  id,
  metadata: { instructionDelta: "Sample delta", instructionSources: "Sample sources", notice: "Sample notice" },
  text: "Sample instructions",
  time: { created },
  type: "system",
})

/** `data` of `GET /api/session/<id>` for a session that is not a subagent's: it has no `parentID`. */
export const rootSession = (id: string, extra: Record<string, unknown> = {}) => ({
  cost: 0,
  id,
  location: { directory: "/sample/project" },
  outcome: "succeeded",
  permissions: [{ action: "browser", effect: "allow", resource: "*" }],
  projectID: "sample0project0id",
  time: { busy: 1797522326597, created: 1797521844324, idle: 1797522338645, updated: 1797522834944, viewed: 1797521844820 },
  title: "Sample session",
  tokens: tokens(),
  ...extra,
})

/** `data` of `GET /api/session/<id>` for a subagent's session. */
export const childSession = (id: string, parentID: string) => {
  const { permissions: _, ...rest } = rootSession(id, { parentID, title: "Sample subagent session" })
  return rest
}

/** The `revert` field of a session while a revert is staged. */
export const staged = (messageID: string) => ({ messageID, snapshot: SNAPSHOT, files: [] })

/** One item of `data` of `GET /api/session/<id>/inbox`. */
export const inboxItem = (id: string, sessionID: string, text = "Sample queued prompt", delivery = "queue", created = 1797522328160) => ({
  delivery,
  id,
  payload: { text },
  sessionID,
  time: { created },
  type: "user",
})

/** How `Server.RequestAsync` answers for a session the server does not have. */
export const gone = (path: string, sessionID: string): Response => ({ ok: false, status: 0, error: `GET ${path}: Session not found: ${sessionID}: http status: 404` })

/** How `Server.RequestAsync` answers when the server cannot be reached. */
export const unreachable = (path: string): Response => ({ ok: false, status: 0, error: `GET ${path}: failed to lookup address information: Name or service not known` })

const cursorFor = (id: string, direction: "next" | "previous") => Buffer.from(JSON.stringify({ id, order: "desc", direction })).toString("base64url")
const cursorID = (cursor: string) => (JSON.parse(Buffer.from(cursor, "base64url").toString()) as { id: string }).id

/**
 * Serves `GET /api/session/<sessionID>/message` the way the server does: newest first, pages of
 * at most `limit` (more than 200 is refused), only the messages of `type` when it is given, an
 * opaque cursor, no `next` on the last page. Any other path answers as a missing session.
 */
export function messageServer(sessionID: string, messages: () => readonly Message[]) {
  const paths: string[] = []
  const request: Request = async (path) => {
    paths.push(path)
    const match = /^\/api\/session\/([^/?]+)\/message\?(.*)$/.exec(path)
    if (!match || decodeURIComponent(match[1]!) !== sessionID) return gone(path, decodeURIComponent(match?.[1] ?? ""))
    const query = new URLSearchParams(match[2])
    const limit = Number(query.get("limit") ?? 50)
    if (limit > 200) return { ok: false, status: 0, error: `GET ${path}: Expected a value less than or equal to 200: http status: 400` }
    const type = query.get("type")
    const newestFirst = messages()
      .filter((message) => type === null || message.type === type)
      .toReversed()
    const cursor = query.get("cursor")
    const start = cursor === null ? 0 : newestFirst.findIndex((message) => message.id === cursorID(cursor)) + 1
    const data = newestFirst.slice(start, start + limit)
    const more = start + data.length < newestFirst.length
    const page = { data, cursor: { ...(more ? { next: cursorFor(data.at(-1)!.id, "next") } : {}), previous: cursorFor(data[0]?.id ?? "", "previous") } }
    return { ok: true, status: 200, json: page }
  }
  return { request, paths }
}

/** A sample id shaped like the server's: `msg_` and 26 more characters. */
export const msgID = (n: number, tag = "u") => `msg_${String(n).padStart(12, "0")}${tag}Sample`.padEnd(30, "x")

/** `turns` exchanges as the server lists them, oldest first: a question, its answer, an idle mark. */
export const transcript = (turns: number, from = 1797521844324) =>
  Array.from({ length: turns }, (_, index) => {
    const at = from + index * 1000
    return [user(msgID(index + 1, "u"), at), assistant(msgID(index + 1, "a"), at + 10), idle(msgID(index + 1, "i"), at + 20)]
  }).flat()
