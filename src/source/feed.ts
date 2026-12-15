import { createEffect, createMemo, createSignal, on, onCleanup, untrack } from "solid-js"
import { buildModel } from "../model/build"
import type { CompactionInput, MessageID, Model, UserInput } from "../model/types"
import { fetchAll, mergeOrder, toCompactionInput, toPendingInput, toUserInput, type MessageLister } from "./fetch"

/** What Waypoints reads from a mounted session. OpenCode's `MountedSession` has this shape. */
export interface FeedSession {
  readonly key: string
  readonly id: string
  readonly server: {
    readonly connected: boolean
    readonly client: { readonly message: MessageLister }
    readonly data: {
      readonly session: {
        get(sessionID: string): { parentID?: unknown; revert?: { messageID?: unknown } | null } | undefined
        readonly message: {
          list(sessionID: string): readonly unknown[]
          sync(sessionID: string): Promise<void>
          more(sessionID: string): boolean
        }
        readonly pending: { list(sessionID: string): readonly unknown[] }
      }
      on(type: "session.revert.committed", handler: (event: { data: { sessionID?: unknown } }) => void): () => void
    }
  }
}

export interface SessionFeed {
  status(): "idle" | "loading" | "ready" | "error"
  /** Undefined until the complete list of the routed session is known. */
  model(): Model | undefined
  /**
   * The ids of every message of the user that exists, including those a staged revert
   * hides and those still pending. Undefined until the list is whole.
   */
  existing(): ReadonlySet<MessageID> | undefined
  /** The ids of every message the app has loaded, in transcript order. */
  loadedOrder(): readonly MessageID[]
  retry(): void
}

interface Fetched {
  readonly users: readonly UserInput[]
  readonly compactions: readonly CompactionInput[]
}

interface State {
  readonly key: string | undefined
  readonly status: "idle" | "loading" | "ready" | "error"
  /** The complete lists from the server; absent when the app has the whole transcript loaded. */
  readonly fetched?: Fetched
  /** The list was confirmed by a load that finished after the session was shown or reconnected. */
  readonly verified?: boolean
}

const REMEMBERED = 8
const RETRY_FIRST = 2_000
const RETRY_MAX = 60_000

const defined = <T>(value: T | undefined): value is T => value !== undefined
/** What the app exposes is not a stable API: a failure gives nothing rather than an exception in the app. */
function attempt<T>(probe: () => T): T | undefined {
  try {
    return probe()
  } catch {
    return undefined
  }
}
const stringOrUndefined = (value: unknown) => (typeof value === "string" ? value : undefined)

function sameModel(left: Model | undefined, right: Model | undefined): boolean {
  if (left === right) return true
  if (!left || !right || left.items.length !== right.items.length) return false
  return left.items.every((item, index) => {
    const other = right.items[index]!
    if (item.kind !== other.kind || item.id !== other.id) return false
    if (item.kind === "waypoint" && other.kind === "waypoint") return item.number === other.number && item.preview === other.preview && item.files === other.files && item.created === other.created
    if (item.kind === "compaction" && other.kind === "compaction") return item.status === other.status && item.reason === other.reason && item.created === other.created
    if (item.kind === "pending" && other.kind === "pending") return item.delivery === other.delivery && item.preview === other.preview
    return false
  })
}

/**
 * Keeps the numbered list of the routed session. The app only loads the newest part of a
 * long transcript, so the complete list of the user's messages comes from the server and
 * is joined with what the app has loaded. No number is offered before that list is whole.
 */
export function createSessionFeed(session: () => FeedSession | undefined): SessionFeed {
  const [state, setState] = createSignal<State>({ key: undefined, status: "idle" })
  const remembered = new Map<string, Fetched>()
  let run = 0
  let controller: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let failures = 0

  const stop = () => {
    run++
    controller?.abort()
    controller = undefined
    clearTimeout(timer)
  }
  onCleanup(stop)

  const remember = (key: string, value: Fetched | undefined) => {
    remembered.delete(key)
    if (!value) return
    remembered.set(key, value)
    if (remembered.size > REMEMBERED) remembered.delete(remembered.keys().next().value!)
  }

  /** A remembered list is exact only while its newest message is still among the loaded ones. */
  const trusted = (value: Fetched, current: FeedSession) => {
    const newest = value.users.at(-1)?.id
    return newest !== undefined && current.server.data.session.message.list(current.id).some((message) => (message as { id?: unknown } | null)?.id === newest)
  }

  /** `quiet` keeps what is shown while it loads; otherwise the list is hidden until it is whole again. */
  function load(current: FeedSession, quiet: boolean) {
    stop()
    const mine = run
    const signal = (controller = new AbortController()).signal
    const { key, id } = current
    if (!quiet) setState({ key, status: "loading" })
    const work = async () => {
      const messages = current.server.data.session.message
      await messages.sync(id)
      if (mine !== run) return
      let fetched: Fetched | undefined
      if (messages.more(id)) {
        const lister = current.server.client.message
        const [users, compactions] = await Promise.all([fetchAll(lister, id, "user", signal), fetchAll(lister, id, "compaction", signal)])
        if (mine !== run) return
        fetched = { users: users.map(toUserInput).filter(defined), compactions: compactions.map(toCompactionInput).filter(defined) }
      }
      failures = 0
      remember(key, fetched)
      setState({ key, status: "ready", fetched, verified: true })
    }
    work().catch(() => {
      if (mine !== run) return
      if (!quiet) setState({ key, status: "error" })
      timer = setTimeout(() => {
        const now = untrack(session)
        if (now?.key === key) load(now, quiet)
      }, Math.min(RETRY_MAX, RETRY_FIRST * 2 ** failures++))
    })
  }

  createEffect(
    on(
      () => session()?.key,
      (key) => {
        const current = untrack(session)
        failures = 0
        if (!current || key === undefined) {
          stop()
          setState({ key: undefined, status: "idle" })
          return
        }
        const known = remembered.get(key)
        if (known && attempt(() => trusted(known, current))) {
          setState({ key, status: "ready", fetched: known })
          load(current, true)
        } else load(current, false)
        // Committing a revert deletes messages for good: every number after it may change.
        const off = attempt(() =>
          current.server.data.on("session.revert.committed", (event) => {
            if (event.data.sessionID !== current.id) return
            remembered.delete(key)
            load(current, false)
          }),
        )
        if (off) onCleanup(off)
      },
    ),
  )

  // Messages may have come and gone while the server was unreachable.
  createEffect(
    on(
      () => attempt(() => session()?.server.connected),
      (connected, before) => {
        const current = untrack(session)
        if (!current || !connected || before !== false) return
        // What was known may be out of date. Keep showing it only if it still fits what the app has loaded.
        const now = untrack(state)
        const keep = now.key === current.key && now.status === "ready" && (!now.fetched || !!attempt(() => trusted(now.fetched!, current)))
        if (keep) setState({ ...now, verified: false })
        load(current, keep)
      },
    ),
  )

  // The app can drop a loaded transcript and read its newest part again; the live list is then no longer whole.
  createEffect(() => {
    const current = session()
    const now = state()
    if (current && now.key === current.key && now.status === "ready" && !now.fetched && attempt(() => current.server.data.session.message.more(current.id))) load(current, false)
  })

  // What the app exposes here is not a stable API. If a release changes it, there is no list
  // rather than an exception in the app.
  const view = createMemo(() => {
    try {
      const current = session()
      const now = state()
      if (!current || now.key !== current.key || now.status !== "ready") return undefined
      const data = current.server.data.session
      const live = data.message.list(current.id)
      const whole = !data.message.more(current.id)
      if (!whole && !now.fetched) return undefined
      const liveUsers = live.map(toUserInput).filter(defined)
      const liveCompactions = live.map(toCompactionInput).filter(defined)
      const users = whole || !now.fetched ? liveUsers : mergeOrder(now.fetched.users, liveUsers)
      const pending = data.pending.list(current.id).map(toPendingInput).filter(defined)
      const info = data.get(current.id)
      const model = buildModel({
        users,
        compactions: whole || !now.fetched ? liveCompactions : mergeOrder(now.fetched.compactions, liveCompactions),
        pending,
        revertMessageID: stringOrUndefined(info?.revert?.messageID),
        child: typeof info?.parentID === "string",
      })
      return { model, existing: new Set([...users.map((user) => user.id), ...pending.map((item) => item.id)]) }
    } catch {
      return undefined
    }
  })
  // The app's list changes with every streamed token; the same list must stay the same object.
  const model = createMemo(() => view()?.model, undefined, { equals: sameModel })
  // Only a list a finished load has confirmed says which messages exist: marks are deleted on its word.
  const existing = createMemo(() => (state().verified ? view()?.existing : undefined), undefined, {
    equals: (left, right) => left === right || (!!left && !!right && left.size === right.size && [...left].every((id) => right.has(id))),
  })

  const loadedOrder = createMemo(() => {
    try {
      const current = session()
      if (!current) return []
      return current.server.data.session.message
        .list(current.id)
        .map((message) => stringOrUndefined((message as { id?: unknown } | null)?.id))
        .filter(defined)
    } catch {
      return []
    }
  })

  return {
    status: () => state().status,
    model,
    existing,
    loadedOrder,
    retry() {
      const current = untrack(session)
      if (!current) return
      failures = 0
      load(current, untrack(state).status === "ready")
    },
  }
}
