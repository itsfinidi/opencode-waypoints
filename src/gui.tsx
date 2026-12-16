// OpenCode Waypoints: the window part. It registers the strip in the session header,
// the stylesheets, three commands and a settings section. It never changes a session:
// it reads messages and stores its own marks and preferences.
import { Command, Plugin, SettingsPage, Slot, Store, Style } from "@opencode/plugin/gui"
import { Schema } from "effect"
import { createEffect, createMemo, createSignal, ErrorBoundary, onCleanup, Show, untrack, type JSX } from "solid-js"
import { Portal } from "solid-js/web"
import { dayOf, formatDay, formatSpan, formatTime } from "./dates"
import { turnInView } from "./host/active"
import { diagnose } from "./host/diagnose"
import { jump, type JumpHost } from "./host/jump"
import { numbersCSS } from "./host/numbers"
import { capture, restore } from "./host/position"
import { findTimeline, measure, watch, type RailBox, type Timeline } from "./host/timeline"
import { messages } from "./i18n"
import { popBack, pushBack, type ReadingPoint } from "./model/back"
import { waypointFor } from "./model/build"
import { withDays } from "./model/days"
import { MARK_COLORS, pruneMarks, setMark, visibleItems, type MarkColor, type Marks } from "./model/marks"
import type { MessageID } from "./model/types"
import { createSessionFeed, type FeedSession } from "./source/feed"
import { replyStart } from "./source/fetch"
import { Rail } from "./ui/Rail"
import railCSS from "./ui/rail.css?inline"

/** The strip shows from this many messages on. */
const MIN_WAYPOINTS = 2
/** With less free margin than this beside the text, the strip goes compact. */
const ROOM_NEEDED = 40
/** How often the timeline is looked for again, in case the app rebuilt it. */
const LOCATE_EVERY = 1_000

const declarations = Plugin.define({
  stores: {
    prefs: Store.global(Schema.Struct({ rail: Schema.Boolean, numbers: Schema.Boolean }), { rail: true, numbers: true }),
    marks: Store.session(Schema.Struct({ version: Schema.Literal(1), marks: Schema.Record(Schema.String, Schema.Literals(MARK_COLORS)) }), { version: 1, marks: {} }),
  },
  i18n: messages,
})

const NO_MARKS: Marks = { version: 1, marks: {} }

/** Runs code that touches the app's internals; a failure gives nothing rather than an exception in the app. */
function attempt<T>(probe: () => T): T | undefined {
  try {
    return probe()
  } catch {
    return undefined
  }
}

const setup: Plugin.Setup<typeof declarations> = (ctx) => {
  const current = () => attempt(() => ctx.sessions.current())
  const feed = createSessionFeed(() => current() as FeedSession | undefined)
  const prefs = () => attempt(() => ctx.stores.prefs.value) ?? { rail: true, numbers: true }
  const marksStore = () => {
    const session = current()
    return session ? attempt(() => ctx.stores.marks(session)) : undefined
  }
  const marks = createMemo<Marks>(() => {
    const value = attempt(() => marksStore()?.value)
    return value ? { version: 1, marks: { ...value.marks } } : NO_MARKS
  })

  // State that lives only while the window does.
  const [stacks, setStacks] = createSignal<ReadonlyMap<string, readonly ReadingPoint[]>>(new Map())
  const [filtered, setFiltered] = createSignal<ReadonlySet<string>>(new Set())
  const [seeking, setSeeking] = createSignal<{ key: string; id: MessageID }>()
  const [turn, setTurn] = createSignal<MessageID | "end">()
  /** The timeline on screen, and a way to read its position again after a jump. */
  const [shown, setShown] = createSignal<{ timeline(): Timeline | undefined; refresh(): void }>()
  let controller: AbortController | undefined
  onCleanup(() => controller?.abort())

  const active = createMemo(() => {
    const model = feed.model()
    const now = turn()
    if (!model || now === undefined) return undefined
    if (now === "end") return model.items.findLast((item) => item.kind === "waypoint")?.id
    return waypointFor(model, feed.loadedOrder(), now)
  })
  const hasMarks = createMemo(() => {
    const model = feed.model()
    const now = marks().marks
    return !!model && model.items.some((item) => item.kind === "waypoint" && now[item.id] !== undefined)
  })
  const onlyMarked = createMemo(() => {
    const key = current()?.key
    return key !== undefined && filtered().has(key) && hasMarks()
  })
  const stack = () => {
    const key = current()?.key
    return (key !== undefined && stacks().get(key)) || []
  }
  const setStack = (key: string, next: readonly ReadingPoint[]) => setStacks((all) => new Map(all).set(key, next))

  function jumpHost(): JumpHost {
    return {
      path: () => ctx.router.path(),
      run: (command) => ctx.commands.run(command),
      loaded: (id) => {
        const session = current()
        return !!session && session.server.data.session.message.get(session.id, id) !== undefined
      },
      more: () => {
        const session = current()
        return !!session && session.server.data.session.message.more(session.id)
      },
      loadMore: async (signal) => {
        const session = current()
        if (session) await session.server.data.session.message.loadMore(session.id, { signal })
      },
      neighbour: (id) => {
        const waypoints = feed.model()?.items.filter((item) => item.kind === "waypoint") ?? []
        const index = waypoints.findIndex((item) => item.id === id)
        return index < 0 ? undefined : (waypoints[index + 1] ?? waypoints[index - 1])?.id
      },
      timeline: () => shown()?.timeline(),
      sessionKey: () => current()?.key,
    }
  }

  // Nothing below may throw or reject into the app: these run from clicks and commands.
  async function go(id: MessageID) {
    let mine: AbortController | undefined
    try {
      const session = current()
      const model = feed.model()
      const host = jumpHost()
      const timeline = host.timeline()
      const number = model?.numbers.get(id)
      if (!session || !model || !timeline || number === undefined) return
      controller?.abort()
      mine = controller = new AbortController()
      const from = active()
      const point = capture(timeline)
      setSeeking({ key: session.key, id })
      const result = await jump(host, { sessionKey: session.key, id, steps: number - (model.numbers.get(from ?? id) ?? number) }, mine.signal)
      if (controller === mine) setSeeking(undefined)
      shown()?.refresh()
      if (result === "failed") ctx.toast.show({ title: ctx.t("jump.failed", { number }), variant: "error" })
      if (result !== "arrived") return
      // Only a jump that moved the view leaves a point to go back to.
      const after = host.timeline()
      if (after && JSON.stringify(capture(after)) !== JSON.stringify(point)) setStack(session.key, pushBack(untrack(stacks).get(session.key) ?? [], point))
    } catch {
      if (!mine || controller === mine) setSeeking(undefined)
    }
  }

  async function back() {
    try {
      const session = current()
      if (!session) return
      const { point, rest } = popBack(untrack(stacks).get(session.key) ?? [])
      if (!point) return
      setStack(session.key, rest)
      controller?.abort()
      const mine = (controller = new AbortController())
      setSeeking(undefined)
      const result = await restore(jumpHost(), point, mine.signal, session.key)
      shown()?.refresh()
      if (result === "failed") ctx.toast.show({ title: ctx.t("back.failed"), variant: "error" })
    } catch {}
  }

  const cancel = () => {
    controller?.abort()
    setSeeking(undefined)
  }
  // Marks are changed one at a time in what is stored, never written whole from what this
  // window last saw: another window may have changed them, or they may not have loaded yet.
  const mark = (id: MessageID, color: MarkColor | undefined) =>
    void attempt(() => {
      const store = marksStore()
      if (!store?.ready() || setMark(marks(), id, color) === marks()) return
      store.update((draft) => {
        if (color) draft.marks[id] = color
        else delete draft.marks[id]
      })
    })
  const toggleFilter = () => {
    const key = current()?.key
    if (key === undefined) return
    setFiltered((all) => {
      const next = new Set(all)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }

  // A mark is dropped only when a complete list confirms its message no longer exists.
  createEffect(() => {
    const existing = feed.existing()
    const store = marksStore()
    if (!existing || !store || feed.status() !== "ready" || !attempt(() => store.ready())) return
    const now = marks()
    if (pruneMarks(now, existing) === now) return
    attempt(() =>
      store.update((draft) => {
        for (const id of Object.keys(draft.marks)) if (!existing.has(id)) delete draft.marks[id]
      }),
    )
  })

  const time = (created: number) => attempt(() => formatTime(attempt(() => ctx.locale.locale()), created)) ?? ""
  const reply = (id: MessageID) => {
    const session = current()
    return session ? attempt(() => replyStart(session.server.data.session.message.list(session.id), id)) : undefined
  }

  /** What the header slot renders for one timeline: an invisible anchor, and the strip while that timeline is on screen. */
  function Mount(props: { session: { key: string }; active: boolean }): JSX.Element {
    let anchor!: HTMLSpanElement
    const [timeline, setTimeline] = createSignal<Timeline>()
    const [box, setBox] = createSignal<RailBox>()

    // The app rebuilds the timeline in some cases (the "New timeline" setting, for one).
    const locate = () => {
      const now = untrack(timeline)
      if (now && now.root.isConnected && now.viewport.isConnected && now.visible.isConnected) return
      setTimeline(findTimeline(anchor))
    }
    createEffect(() => {
      if (!props.active) return void setTimeline(undefined)
      locate()
      const timer = setInterval(locate, LOCATE_EVERY)
      onCleanup(() => clearInterval(timer))
    })
    createEffect(() => {
      const now = timeline()
      if (!now) return void setBox(undefined)
      const refresh = () => {
        setBox(attempt(() => measure(now)))
        setTurn(attempt(() => turnInView(now)))
      }
      refresh()
      const handle = { timeline, refresh }
      setShown(handle)
      const stop = watch(now, refresh)
      onCleanup(() => {
        stop()
        setShown((previous) => (previous === handle ? undefined : previous))
        setTurn(undefined)
      })
    })

    // On the left of the conversation; in a right-to-left interface, on the right.
    const side = () => (attempt(() => ctx.locale.direction()) === "rtl" ? "right" : "left")
    const model = createMemo(() => (props.active && current()?.key === props.session.key ? feed.model() : undefined))
    const visible = createMemo(() => {
      const list = model()
      const place = box()
      return list && place && list.count >= MIN_WAYPOINTS && prefs().rail && !attempt(() => ctx.layout.narrow()) ? { list, place } : undefined
    })

    return (
      <>
        <span ref={anchor} hidden />
        <Show when={visible()}>
          {(view) => {
            // The list alone: what `view` gives changes with every scrolled frame, because the strip's place is in it.
            const list = createMemo(() => view().list)
            // A memo: the strip reads its rows again each time the message being read changes.
            const rows = createMemo(() => {
              const items = visibleItems(list(), marks(), onlyMarked())
              // Without days rather than without a strip, should finding them ever fail.
              return attempt(() => withDays(items, dayOf)) ?? items
            })
            return (
              <Portal>
                <Rail
                  items={rows()}
                  marks={marks()}
                  active={active()}
                  activeNumber={view().list.numbers.get(active() ?? "")}
                  box={view().place}
                  compact={(side() === "left" ? view().place.roomLeft : view().place.roomRight) < ROOM_NEEDED}
                  side={side()}
                  canGoBack={stack().length > 0}
                  hasMarks={hasMarks()}
                  onlyMarked={onlyMarked()}
                  seeking={seeking()?.key === props.session.key ? seeking()?.id : undefined}
                  reply={reply}
                  t={(key, params) => ctx.t(key as never, params)}
                  plural={(key, count) => ctx.plural(key as never, count)}
                  time={time}
                  day={(created) => attempt(() => formatDay(attempt(() => ctx.locale.locale()), created)) ?? ""}
                  span={(from, to) => attempt(() => formatSpan(attempt(() => ctx.locale.locale()), from, to)) ?? ""}
                  onJump={(id) => void go(id)}
                  onCancelJump={cancel}
                  onBack={() => void back()}
                  onMark={mark}
                  onToggleOnlyMarked={toggleFilter}
                />
              </Portal>
            )
          }}
        </Show>
      </>
    )
  }

  ctx.add(Slot, {
    at: "session.header",
    order: 100,
    render: (input) => (
      <ErrorBoundary fallback={null}>
        <Mount session={input.session} active={input.active} />
      </ErrorBoundary>
    ),
  })

  ctx.add(Style, railCSS)
  // The number on each message. Reactive: the host replaces it when the list or the marks change.
  ctx.add(Style, () =>
    attempt(() => {
      const model = feed.model()
      return prefs().numbers && model ? numbersCSS(model, marks()) : undefined
    }),
  )

  ctx.add(
    Command,
    (): Command => ({
      id: "toggle",
      title: ctx.t("command.toggle"),
      run: () => ctx.stores.prefs.update((draft) => void (draft.rail = !draft.rail)),
    }),
  )
  ctx.add(
    Command,
    (): Command => ({
      id: "back",
      title: ctx.t("command.back"),
      enabled: stack().length > 0,
      run: () => void back(),
    }),
  )
  ctx.add(
    Command,
    (): Command => ({
      id: "diagnose",
      title: ctx.t("command.diagnose"),
      run: () => {
        const result = diagnose(jumpHost(), ctx.app.version)
        const lines = Object.entries(result.hooks).map(([name, state]) => `${name}: ${state}`)
        void ctx.dialogs.alert({ title: ctx.t("command.diagnose"), description: [`OpenCode ${result.version}`, ...lines].join("\n") })
      },
    }),
  )

  ctx.add(SettingsPage, {
    id: "waypoints",
    page: "general",
    get title() {
      return ctx.t("settings.title")
    },
    get entries() {
      return [
        { id: "rail", title: ctx.t("settings.rail") },
        { id: "numbers", title: ctx.t("settings.numbers") },
      ]
    },
    render: () => (
      <ctx.ui.SettingsSection title={ctx.t("settings.title")}>
        <ctx.ui.SettingsRow id="rail" title={ctx.t("settings.rail")}>
          <ctx.ui.Switch label={ctx.t("settings.rail")} hideLabel checked={prefs().rail} onChange={(value) => ctx.stores.prefs.update((draft) => void (draft.rail = value))} />
        </ctx.ui.SettingsRow>
        <ctx.ui.SettingsRow id="numbers" title={ctx.t("settings.numbers")}>
          <ctx.ui.Switch label={ctx.t("settings.numbers")} hideLabel checked={prefs().numbers} onChange={(value) => ctx.stores.prefs.update((draft) => void (draft.numbers = value))} />
        </ctx.ui.SettingsRow>
      </ctx.ui.SettingsSection>
    ),
  })
}

export default Plugin.define({ ...declarations, setup })
