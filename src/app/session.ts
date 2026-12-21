// The session this window shows, and keeping its list current.
import { markKey } from "../model/marks"
import type { MessageID, Model } from "../model/types"
import type { Feed } from "../source/feed"
import { readFacts, type SessionFacts } from "../source/facts"
import { isGone, safeID, SessionGone, shape, SourceFailure, type Request } from "../source/messages"
import { guard } from "../guard"

/** A session the window routes: its id and the key of its own server (`local` for the app's). */
export interface Routed {
  id: string
  server: string
}

export interface SessionTracker {
  current(): Routed | undefined
  /** Calls `listener` after the window routes another session, or none. */
  onChange(listener: () => void): void
  /** The session's history has been rewound, restored or replaced. */
  onRevert(listener: () => void): void
  /** Opens the session routed now and starts following the app. Call it once everything listens. */
  start(): void
}

/** The complete list of the routed session, as the numbers under replies and in menus read it. */
export interface Shown {
  sessionID: string
  /** The session's key in the marks book. */
  key: string
  model: Model
}

/** The routed session's complete list; undefined while it is loading, failing, or another session's. */
export function shownList(feed: Feed, session: SessionTracker): Shown | undefined {
  const state = feed.state()
  const current = session.current()
  if (state.status !== "ready" || current === undefined || state.sessionID !== current.id) return undefined
  return { sessionID: state.sessionID, key: markKey(current.server, current.id), model: state.model }
}

/** The server events after which the list may have changed. The text and step stream is not among them. */
export const REFRESH_EVENTS: ReadonlySet<string> = new Set([
  "session.inbox.enqueued",
  "session.inbox.delivered",
  "session.execution.succeeded",
  "session.compaction.started",
  "session.compaction.ended",
  "session.revert.staged",
  "session.revert.cleared",
  "session.revert.committed",
])

/** A session as Waypoints can use it: a plain id and a server key, or nothing. */
function routedOf(value: unknown): Routed | undefined {
  const session = shape(value)
  const id = safeID(session?.id)
  const server = session?.serverId
  return id !== undefined && typeof server === "string" && server !== "" ? { id, server } : undefined
}

/**
 * Follows `Sessions.RoutedChanged` and opens the feed on the routed session; refreshes it on
 * that session's own server events; reloads it when the server connection comes back (the feed
 * ignores a refresh while it has failed). Nothing happens before `start`. Not on
 * `Timeline.Changed`: OpenCode Desktop 2.6.1 fires it 3 or 4 times for every page of older
 * history it loads as the user scrolls up, and nothing in the list changes then.
 */
export function trackSession(ctx: WindowContext, feed: Feed): SessionTracker {
  let current: Routed | undefined
  let events: Connection | undefined
  const listeners: (() => void)[] = []
  const reverts: (() => void)[] = []
  const server = guard("session.server", () => ctx.GetService("Server"), undefined)

  function follow(value: unknown) {
    const next = routedOf(value)
    if (next?.id === current?.id && next?.server === current?.server) return
    guard("session.events", () => events?.Disconnect(), undefined)
    events = undefined
    current = next
    // The same id on another server is another session: start over either way. The feed keeps
    // the server it opened with for every request of this session.
    feed.open(undefined)
    feed.open(next?.id, next?.server)
    if (next && server) {
      events = guard(
        "session.events",
        () =>
          server.OnEvent("session.", { server: next.server }).Connect((event) =>
            guard(
              "session.event",
              () => {
                const value = shape(event)
                if (shape(value?.data)?.sessionID !== next.id || typeof value?.type !== "string" || !REFRESH_EVENTS.has(value.type)) return
                if (value.type.startsWith("session.revert.")) for (const listener of reverts) guard("session.revert", listener, undefined)
                feed.refresh()
              },
              undefined,
            ),
          ),
        undefined,
      )
    }
    for (const listener of listeners) guard("session.listener", listener, undefined)
  }

  return {
    current: () => current,
    onChange: (listener) => void listeners.push(listener),
    onRevert: (listener) => void reverts.push(listener),
    start() {
      guard("session.routed", () => {
        const sessions = ctx.GetService("Sessions")
        // OpenCode Desktop 2.6.1's RoutedChanged gives the session without its server; Routed()
        // has it. A signal for a session Routed() does not show opens nothing: the server is never guessed.
        const withServer = (signalled: unknown) => {
          const value = shape(signalled)
          if (value === undefined || (typeof value.serverId === "string" && value.serverId !== "")) return value
          const now = shape(sessions.Routed())
          return now !== undefined && now.id === value.id ? now : undefined
        }
        sessions.RoutedChanged.Connect((session) => guard("session.routed", () => follow(withServer(session)), undefined))
        follow(sessions.Routed())
      }, undefined)
      guard("session.connected", () =>
        server?.Connected.Connect((up) =>
          guard(
            "session.connected",
            () => {
              if (up !== true || current === undefined) return
              feed.open(undefined)
              feed.open(current.id, current.server)
            },
            undefined,
          ),
        ),
      undefined)
    },
  }
}

/** A GET to the server with the key `key`, answered the way the feed reads it. */
export function serverRequest(server: ServerService, key: string | undefined): Request {
  return async (path) => {
    if (key === undefined) throw new Error("No session is routed")
    const response = shape(await server.RequestAsync("GET", path, undefined, { server: key }))
    const error = response?.error
    return {
      ok: response?.ok === true,
      status: typeof response?.status === "number" ? response.status : 0,
      json: response?.json,
      ...(typeof error === "string" ? { error } : {}),
    }
  }
}

/**
 * The facts of exactly `sessionID`: its session and its inbox. Rejects with `SourceFailure` when
 * either cannot be read (`facts`) or is not what the server sends, another session included
 * (`shape`); with `SessionGone` when the server says the session is gone.
 */
export function sessionFacts(request: Request): (sessionID: string) => Promise<SessionFacts | undefined> {
  return async (sessionID) => {
    const path = `/api/session/${encodeURIComponent(sessionID)}`
    const [session, inbox] = await Promise.all([request(path), request(`${path}/inbox`)])
    // Only this answer may say the session is gone; the inbox's 404 is a failure.
    if (isGone(session, sessionID)) throw new SessionGone(sessionID)
    if (!session.ok || !inbox.ok) throw new SourceFailure("facts", "The session's details or its inbox failed")
    const data = shape(session.json)?.data
    const facts = shape(data)?.id === sessionID ? readFacts(data, shape(inbox.json)?.data) : undefined
    if (facts === undefined) throw new SourceFailure("shape", "The session's details or its inbox are not what the server sends")
    return facts
  }
}
