// A stand-in for OpenCode Desktop 2.6's window context: the services Waypoints uses, the
// contributions it adds, signals the test fires, and a task clock the test moves by hand.
import { vi } from "vitest"
import type { Host } from "../../src/app/window"
import { gone, messageServer } from "./api"
import { fakeTexts, fakeUi } from "./ui"

type Listener = (...args: any[]) => unknown

/** A host signal the test fires with `emit`. */
export function fakeSignal() {
  const listeners = new Set<Listener>()
  const signal = {
    Connect(callback: Listener) {
      listeners.add(callback)
      return {
        get Connected() {
          return listeners.has(callback)
        },
        Disconnect: () => void listeners.delete(callback),
      }
    },
    Once(callback: Listener) {
      const once = (...args: unknown[]) => {
        listeners.delete(once)
        return callback(...args)
      }
      return signal.Connect(once)
    },
    Wait: () => new Promise<void>(() => {}),
    /** Calls every listener the way the host does: one that throws does not stop the others. */
    emit(...args: unknown[]) {
      for (const listener of [...listeners]) {
        try {
          const result = listener(...args)
          if (result instanceof Promise) result.catch(() => {})
        } catch {
          // The host keeps going; the test looks at what the plugin recorded instead.
        }
      }
    },
    listeners: () => listeners.size,
  }
  return signal
}

/** A signal the plugin fires itself, with its version. */
function scriptSignal() {
  let version = 0
  const signal = fakeSignal()
  return { ...signal, Fire: (...args: unknown[]) => (version++, signal.emit(...args)), Version: () => version }
}

/** `task` with a clock that moves only when the test calls `advance`. */
export function fakeClock() {
  let now = 0
  let order = 0
  const timers: { at: number; order: number; run: () => void; done: boolean }[] = []
  const handle = (timer: { done: boolean }) => ({ cancel: () => void (timer.done = true) })
  const task = {
    delay(seconds: number, callback: Listener, ...args: unknown[]) {
      const timer = { at: now + seconds, order: order++, run: () => void callback(...args), done: false }
      timers.push(timer)
      return handle(timer)
    },
    spawn(callback: Listener, ...args: unknown[]) {
      try {
        const result = callback(...args)
        if (result instanceof Promise) result.catch(() => {})
      } catch {
        // `task.spawn` catches, as the host's does.
      }
      return { cancel() {} }
    },
  }
  /** Lets every answer that is already due reach the plugin. */
  const flush = async () => {
    for (let round = 0; round < 3; round++) await new Promise((resolve) => setTimeout(resolve, 0))
  }
  /** Moves the clock `seconds` on, running every timer that falls due in order, with the answers they start. */
  async function advance(seconds: number) {
    const end = now + seconds
    for (;;) {
      await flush()
      const due = timers.filter((timer) => !timer.done && timer.at <= end).sort((a, b) => a.at - b.at || a.order - b.order)[0]
      if (!due) break
      now = due.at
      due.done = true
      due.run()
    }
    now = end
    await flush()
  }
  const pending = () => timers.filter((timer) => !timer.done).length
  return { task, advance, flush, pending, now: () => now }
}

type Stored = { data: unknown; messages: { id: string; type: string }[]; inbox: unknown[] }

/** The sessions each server has, by `<server>/<session id>`, answered the way `Server.RequestAsync` answers. */
export function fakeServer() {
  const sessions = new Map<string, Stored>()
  const paths: { server: string; path: string }[] = []
  const RequestAsync = vi.fn(async (_method: string, path: string, _body?: unknown, options?: { server?: string }) => {
    const server = options?.server ?? "local"
    paths.push({ server, path })
    const match = /^\/api\/session\/([^/?]+)(\/message\?.*|\/inbox)?$/.exec(path)
    const id = decodeURIComponent(match?.[1] ?? "")
    const stored = sessions.get(`${server}/${id}`)
    if (!match || !stored) return { text: "", ...gone(path, id) }
    if (match[2] === "/inbox") return { ok: true, status: 200, json: { data: stored.inbox }, text: "" }
    if (match[2]) return { text: "", ...(await messageServer(id, () => stored.messages).request(path)) }
    return { ok: true, status: 200, json: { data: stored.data }, text: "" }
  })
  return {
    sessions,
    paths,
    RequestAsync,
    put: (server: string, id: string, stored: Stored) => void sessions.set(`${server}/${id}`, stored),
  }
}

/** The backing data of `Store`: give the same one to two contexts to see a restart. */
export type StoreData = Map<string, unknown>

export function fakeStore(data: StoreData = new Map()) {
  const values = new Map<string, ReturnType<typeof value>>()
  function value(name: string, fallback: unknown) {
    let version = 0
    const Changed = fakeSignal()
    return {
      Get: () => (data.has(name) ? structuredClone(data.get(name)) : fallback),
      Set(next: unknown) {
        // Plain data only, as the host keeps it.
        data.set(name, JSON.parse(JSON.stringify(next)))
        version++
        Changed.emit(next)
      },
      Version: () => version,
      Changed,
    }
  }
  return {
    data,
    Value(name: string, fallback: unknown) {
      if (!values.has(name)) values.set(name, value(name, fallback))
      return values.get(name)!
    },
  }
}

export const session = (id: string, serverId = "local") => ({ id, serverId, directory: "/sample/project", title: "Sample session", busy: false, version: 1, messagesVersion: 1, cost: 0 })

/** A fake `View`: a memo builds again only when its version changes. */
export function fakeView() {
  const memos = new Map<string, { version: unknown; node: unknown }>()
  let builds = 0
  return {
    dark: false,
    reducedMotion: false,
    Memo(key: string, version: unknown, build: () => unknown) {
      const old = memos.get(key)
      if (old && old.version === version) return old.node
      builds++
      const node = build() ?? null
      memos.set(key, { version, node })
      return node
    },
    Handler: (callback: unknown) => callback,
    builds: () => builds,
  }
}

export interface FakeOptions {
  store?: StoreData
  /** Services that throw on any use. */
  broken?: string[]
}

/** A window context for `startWindow`, and the handles a test drives it with. */
export function fakeCtx(options: FakeOptions = {}) {
  const clock = fakeClock()
  const server = fakeServer()
  const store = fakeStore(options.store)
  const texts = fakeTexts()
  let routed: ReturnType<typeof session> | null = null
  let active: string | null = null
  const turns = new Map<string, { id: string; messageId: string; role: string; text: string; timestamp: number; steps: number; completed: boolean }[]>()

  const services: Record<string, unknown> = {
    Sessions: { Routed: () => routed, Get: () => null, RoutedChanged: fakeSignal(), Changed: fakeSignal() },
    Timeline: {
      Turns: vi.fn((id?: string) => turns.get(id ?? "") ?? []),
      ActiveMessage: () => active,
      ScrollToMessage: vi.fn((_session: string, _message: string, _options?: unknown) => true),
      Changed: fakeSignal(),
      ActiveMessageChanged: fakeSignal(),
    },
    Server: { RequestAsync: server.RequestAsync, OnEvent: vi.fn((_prefix: string, _options?: unknown) => events), Connected: fakeSignal() },
    Store: store,
    I18n: {
      T: (key: string, args?: Record<string, unknown>) => texts.t(key, args),
      Number: (n: number) => String(n),
      Date: (ms: number, style: string) => texts.date.date(ms, style as "time"),
      RelativeDay: (days: number) => texts.date.relativeDay(days),
      Changed: fakeSignal(),
    },
    Menu: { OpenAsync: vi.fn(async (_spec: unknown): Promise<string | null> => null) },
    Toast: { Show: vi.fn(), Info: vi.fn(), Success: vi.fn(), Error: vi.fn() },
    Layout: { Focus: vi.fn() },
  }
  // One event signal for every prefix and server; the test filters nothing.
  const events = fakeSignal()
  const broken = (name: string) =>
    new Proxy(
      {},
      {
        get() {
          throw new Error(`${name} is not available`)
        },
      },
    )

  const slots: { id: string; at: string; render: (view: unknown, props: Record<string, unknown>) => unknown }[] = []
  const added = { commands: [] as unknown[], menuItems: [] as unknown[], settings: [] as unknown[] }
  const contribution = () => ({ Withdraw() {}, Refresh() {} })
  const ctx = {
    id: "opencode-waypoints",
    half: "window",
    contract: "1.21",
    options: {},
    GetService(name: string) {
      if (options.broken?.includes(name)) return broken(name)
      if (!(name in services)) throw new Error(`no service ${name}`)
      return services[name]
    },
    CreateSignal: () => scriptSignal(),
    AddSlot: (spec: (typeof slots)[number]) => (slots.push(spec), contribution()),
    AddCommand: (spec: unknown) => (added.commands.push(spec), contribution()),
    AddMenuItem: (spec: unknown) => (added.menuItems.push(spec), contribution()),
    AddSettingsPage: (spec: unknown) => (added.settings.push(spec), contribution()),
    AddSetting: (spec: unknown) => (added.settings.push(spec), contribution()),
  }
  const view = fakeView()
  const host: Host = { ui: fakeUi(), task: clock.task }

  return {
    ctx: ctx as unknown as WindowContext,
    host,
    clock,
    server,
    store,
    view,
    slots,
    added,
    events,
    services: services as {
      Sessions: { RoutedChanged: ReturnType<typeof fakeSignal> }
      Timeline: {
        Turns: ReturnType<typeof vi.fn>
        ScrollToMessage: ReturnType<typeof vi.fn>
        Changed: ReturnType<typeof fakeSignal>
        ActiveMessageChanged: ReturnType<typeof fakeSignal>
      }
      Server: { Connected: ReturnType<typeof fakeSignal>; OnEvent: ReturnType<typeof vi.fn> }
      Menu: { OpenAsync: ReturnType<typeof vi.fn> }
      Toast: { Show: ReturnType<typeof vi.fn> }
      I18n: { Changed: ReturnType<typeof fakeSignal> }
    },
    /** Routes a session, or none, as the app does when the user opens a tab. */
    route(next: ReturnType<typeof session> | null) {
      routed = next
      ;(services.Sessions as { RoutedChanged: ReturnType<typeof fakeSignal> }).RoutedChanged.emit(next ?? undefined)
    },
    /** The message at the top of the conversation changed. */
    read(id: string | null) {
      active = id
      ;(services.Timeline as { ActiveMessageChanged: ReturnType<typeof fakeSignal> }).ActiveMessageChanged.emit(id ?? undefined)
    },
    /** The turns the app has loaded for a session. */
    loadTurns(sessionID: string, messageIDs: readonly string[]) {
      turns.set(
        sessionID,
        messageIDs.map((messageId) => ({ id: messageId, messageId, role: "user", text: "", timestamp: 0, steps: 0, completed: true })),
      )
    },
    /** What the slot `id` draws now. */
    render(id: string, props: Record<string, unknown>) {
      const slot = slots.find((each) => each.id === id)
      return slot ? slot.render(view, props) : null
    },
  }
}
