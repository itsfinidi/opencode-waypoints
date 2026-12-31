import { buildModel } from "../model/build"
import type { MessageID, Model } from "../model/types"
import { modelInput, type SessionFacts } from "./facts"
import { fetchAll, SessionGone, SourceFailure, type FailureCause, type Request } from "./messages"

/** Refresh calls closer together than this give one fetch. */
export const COALESCE_SECONDS = 0.3
/** The waits before each retry after a failure; the last one repeats. */
export const BACKOFF_SECONDS = [1, 2, 4, 8, 16, 30] as const

export type FeedState =
  | { status: "idle" }
  | { status: "loading"; sessionID: string }
  | {
      status: "ready"
      sessionID: string
      model: Model
      /** Every question of the complete list and of the inbox: what marks, only ever on questions, may be pruned against. */
      existing: ReadonlySet<MessageID>
      /** Whether marks may be dropped against `existing`. Not with a list of no questions, whatever waits in the inbox: a session with marks had some, so it proves too little to lose them for. */
      prunes: boolean
      loadedAt: number
    }
  /**
   * Retried after `retryIn` seconds; without it (too many pages) only the next `open` or
   * `refresh` tries again.
   */
  | { status: "failed"; sessionID: string; cause: FailureCause; retryIn?: number }
  | { status: "gone"; sessionID: string }

export interface FeedDeps {
  /** A GET to `route`, the server the generation was opened with. */
  request: (path: string, route: string | undefined) => ReturnType<Request>
  /**
   * The facts of exactly this session on `route`; undefined is a failure. Rejecting with
   * `SessionGone` is the only way the feed learns that a session is gone.
   */
  facts: (sessionID: string, route: string | undefined) => Promise<SessionFacts | undefined>
  delay: (seconds: number, fn: () => void) => { cancel(): void }
  now: () => number
}

export interface Feed {
  /**
   * Follow this session (none for undefined) on the server `route`. Another id or route drops
   * what is shown at once; every request until the next `open` goes to that `route`.
   */
  open(sessionID: string | undefined, route?: string): void
  /** The session may have changed: fetch it again soon. */
  refresh(): void
  state(): FeedState
  onChange(listener: () => void): () => void
  /** Stop for good: timers cancelled, answers ignored, listeners dropped. */
  close(): void
}

const IDLE: FeedState = { status: "idle" }

/** The fixed word for a failure: its own when it has one, else `fallback`. */
const causeOf = (error: unknown, fallback: FailureCause): FailureCause => (error instanceof SourceFailure ? error.kind : fallback)

/**
 * Keeps the complete list of one session current, without any framework.
 *
 * Every `open` starts a generation; an answer of an older generation never changes the state.
 * Only one fetch runs at a time: a refresh asked for while one runs fetches once more after it.
 * While a refresh runs a ready state stays shown; a failure hides it and retries with backoff
 * (a refresh while failed waits for that retry), except a session of too many pages, which only
 * a refresh or another `open` reads again, and a session its server does not have yet, which a
 * refresh reads at once. A session that is gone is not asked again.
 */
export function createFeed(deps: FeedDeps): Feed {
  let state: FeedState = IDLE
  let generation = 0
  /** The server of the current generation, fixed when it opened. */
  let route: string | undefined
  let closed = false
  let running = false
  let again = false
  let failures = 0
  /** This generation has shown the session: only then does "not found" mean it is gone. */
  let shown = false
  let coalesce: { cancel(): void } | undefined
  let retry: { cancel(): void } | undefined
  const listeners = new Set<() => void>()

  const set = (next: FeedState) => {
    state = next
    for (const listener of [...listeners]) {
      try {
        listener()
      } catch {
        // A listener's failure is its own; the others still hear the change.
      }
    }
  }
  const later = (seconds: number, fn: () => void) => {
    try {
      return deps.delay(seconds, fn)
    } catch {
      return undefined
    }
  }
  const stop = (timer: { cancel(): void } | undefined) => {
    try {
      timer?.cancel()
    } catch {
      // Nothing to do: the generation check below ignores a timer that still fires.
    }
  }
  const stopTimers = () => {
    stop(coalesce)
    stop(retry)
    coalesce = retry = undefined
  }
  /** The session a refresh fetches again: not one that waits for its retry, nor one that is gone. */
  const fetching = (): string | undefined =>
    state.status === "loading" || state.status === "ready" || (state.status === "failed" && (state.retryIn === undefined || state.cause === "missing")) ? state.sessionID : undefined

  function reset() {
    generation++
    stopTimers()
    running = again = false
    failures = 0
    shown = false
  }

  function load(sessionID: string) {
    stop(retry)
    retry = undefined
    running = true
    again = false
    void attempt(sessionID, generation, route)
  }

  async function attempt(sessionID: string, gen: number, via: string | undefined) {
    const live = () => !closed && gen === generation
    try {
      const request: Request = (path) => deps.request(path, via)
      const facts = Promise.resolve().then(() => deps.facts(sessionID, via))
      // Only questions and compactions: never the replies, which can weigh more than the app lets a plugin hold.
      const [users, compactions, read] = await Promise.allSettled([fetchAll(request, sessionID, () => !live(), "user"), fetchAll(request, sessionID, () => !live(), "compaction"), facts])
      // A newer `open` or `close` owns the state now; `Cancelled` only ever comes from that.
      if (!live()) return
      running = false
      // Only the session's details may say it is gone; the list failing proves nothing.
      if (read.status === "rejected" && read.reason instanceof SessionGone) {
        // OpenCode routes a new session before its server has it: until the session has been shown,
        // "not found" means "not there yet", and the first message's event reads it again.
        if (!shown) return fail(sessionID, gen, "missing")
        stopTimers()
        again = false
        return set({ status: "gone", sessionID })
      }
      if (users.status === "rejected") return fail(sessionID, gen, causeOf(users.reason, "list"))
      if (compactions.status === "rejected") return fail(sessionID, gen, causeOf(compactions.reason, "list"))
      if (read.status === "rejected" || read.value === undefined) return fail(sessionID, gen, read.status === "rejected" ? causeOf(read.reason, "facts") : "facts")
      const model = buildModel(modelInput(users.value, compactions.value, read.value))
      // The inbox's prompts are not in the list yet; a mark on one must not be pruned.
      const existing = new Set([...users.value.map((user) => user.id), ...read.value.pending.map((item) => item.id)])
      failures = 0
      shown = true
      set({ status: "ready", sessionID, model, existing, prunes: users.value.length > 0, loadedAt: deps.now() })
      if (again && live()) load(sessionID)
    } catch {
      if (live()) fail(sessionID, gen, "other")
    }
  }

  function fail(sessionID: string, gen: number, cause: FailureCause) {
    running = again = false
    // Walking every page again every 30 s would not make the session any shorter.
    if (cause === "too-many") return set({ status: "failed", sessionID, cause })
    const retryIn = BACKOFF_SECONDS[Math.min(failures, BACKOFF_SECONDS.length - 1)]!
    failures++
    set({ status: "failed", sessionID, cause, retryIn })
    if (closed || gen !== generation) return
    retry = later(retryIn, () => {
      if (closed || gen !== generation) return
      retry = undefined
      load(sessionID)
    })
  }

  return {
    open(sessionID, server) {
      if (closed) return
      const id = sessionID === "" ? undefined : sessionID
      const current = state.status === "idle" ? undefined : state.sessionID
      if (id === current && (id === undefined || server === route)) return
      reset()
      route = id === undefined ? undefined : server
      if (id === undefined) return set(IDLE)
      const gen = generation
      set({ status: "loading", sessionID: id })
      // A listener may already have opened another session or closed the feed.
      if (!closed && gen === generation) load(id)
    },
    refresh() {
      if (closed || coalesce !== undefined || fetching() === undefined) return
      const gen = generation
      coalesce = later(COALESCE_SECONDS, () => {
        if (closed || gen !== generation) return
        coalesce = undefined
        const sessionID = fetching()
        if (sessionID === undefined) return
        if (running) again = true
        else load(sessionID)
      })
    },
    state: () => state,
    onChange(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    close() {
      if (closed) return
      closed = true
      reset()
      listeners.clear()
      state = IDLE
    },
  }
}
