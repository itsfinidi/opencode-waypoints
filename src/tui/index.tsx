// Waypoints in OpenCode's terminal (2.6.6 or later): the grid in the sidebar, `/wp <n>`,
// `/wp-mark <n>`, ↩, the grid switch and diagnostics. The terminal compiles the built
// `tui/index.tsx` itself; `@opencode/plugin/tui`, OpenTUI and Solid come from it at run time.
//
// The part never changes a session: it reads the session's messages, dispatches the terminal's
// own navigation commands, and keeps its marks and its one setting in its own storage.
import { Plugin } from "@opencode/plugin/tui"
import { createEffect, createRoot, createSignal, untrack } from "solid-js"
import { guard, guardAsync, problems } from "../guard"
import { find, isNumber } from "../model/find"
import { preview } from "../model/build"
import type { MessageID } from "../model/types"
import { SAFE_ID } from "../source/messages"
import type { FeedState } from "../source/feed"
import type { Texts } from "../view/texts"
import { whenLive } from "./commands"
import { diagnoseLines, findChoices } from "./dialogs"
import { Grid, type GridApp } from "./GridView"
import { createJumper, morePages, targetOf, type Jumper, type StoreMessage } from "./jump"
import { whenQuiet, type Timers } from "./settle"
import { languageFrom } from "./locale"
import { openMarkDialog } from "./MarkDialog"
import { createTuiFeed, eventFor, missingApi, REFRESH_EVENTS } from "./source"
import { createTuiState, type TuiState } from "./state"
import { createTexts } from "./texts"

/** The package version, put in by scripts/build.mjs; "dev" when the source runs unbuilt. */
declare const WAYPOINTS_VERSION: string | undefined
const VERSION = typeof WAYPOINTS_VERSION === "string" ? WAYPOINTS_VERSION : "dev"

/** The terminal's own commands' group in the palette. */
const GROUP = "Waypoints"
/** The clock and timer of the wait for the terminal's layout (settle.ts). */
const timers: Timers = { now: () => Date.now(), setTimeout: (fn, ms) => void setTimeout(fn, ms) }

type Context = Plugin.Context

/** What runs once the terminal has everything the part needs. */
interface Live {
  feed: () => FeedState
  state: TuiState
  jumper: Jumper
  routed: () => string | undefined
  /** The ready model of the routed session, when it is not a subagent's. */
  shown: () => Extract<FeedState, { status: "ready" }> | undefined
  /** A subagent's session: the part shows and does nothing there. */
  isChild(sessionID: string): boolean
  open(sessionID: string): void
  openMark(sessionID: string, id: MessageID): void
}

export default Plugin.define({
  id: "opencode-waypoints",
  setup: (context) => guard("tui.setup", () => setup(context), undefined),
})

function setup(context: Context): () => void {
  const env = guard("tui.lang", () => (typeof process === "object" && process !== null ? process.env : {}), {})
  const texts = createTexts(languageFrom(env), () => Date.now())
  const missing = missingApi(context)
  const parts: string[] = []
  const cleanups: (() => void)[] = []
  let live: Live | undefined
  let size: { width: number; rows: number } | undefined

  const toast = (message: string) => guard("tui.toast", () => context.ui.toast.show({ message }), undefined)

  const diagnose = () =>
    guardAsync("tui.diagnose", () => {
      const feed = live?.feed() ?? { status: "idle" as const }
      const named = parts.map((part) => (part === "sidebar.content" && size !== undefined ? `${part} ${size.width}×${size.rows}` : part))
      const terminal = guard("tui.diagnose", () => String(context.app.version), "?")
      const message = diagnoseLines(texts, { version: VERSION, terminal, missing, feed, problems: problems(), parts: named }).join("\n")
      return context.ui.dialog.alert({ title: texts.t("diagnose.title"), message })
    })

  /** The number the user gave, or one asked for in a dialog when the palette gave none. */
  const numberFrom = async (input: string | undefined, title: string) => {
    if (typeof input === "string" && input.trim() !== "") return input
    return await context.ui.dialog.prompt({ title })
  }

  /** Runs `fn` with the routed session's complete list, or says it is still loading. */
  const withList = async (input: string | undefined, title: string, fn: (sessionID: string, id: MessageID, number: number) => unknown, words = false) => {
    const now = live
    const sessionID = now?.routed()
    if (now === undefined || sessionID === undefined || now.isChild(sessionID)) return
    if (now.shown() === undefined) {
      // The sidebar may be hidden, and with it the grid that opens the list: open it here.
      now.open(sessionID)
      return void toast(texts.t("tui.loading"))
    }
    const text = await numberFrom(input, title)
    if (text === undefined) return
    const ready = now.shown()
    if (ready === undefined || ready.sessionID !== sessionID) return void toast(texts.t("tui.loading"))
    let target = targetOf(ready.model, text)
    if (target === undefined && words && text.trim() !== "") {
      const found = find(ready.model, text)
      if (found.length === 0 && !isNumber(text)) return void toast(texts.t("tui.find.none", { query: preview(text, 40) }))
      if (found.length === 1) target = found[0]
      else if (found.length > 1) {
        const picked = await context.ui.dialog.select({ title: texts.t("find.title"), options: findChoices(texts, found) })
        if (picked === undefined || now.routed() !== sessionID) return
        target = found.find((item) => item.id === picked)
      }
    }
    if (target === undefined) return void toast(texts.t("tui.jump.unknown", { number: text.trim().slice(0, 12) }))
    await fn(sessionID, target.id, target.number)
  }

  // Enabled whenever the plugin is loaded: when the part can't run, a command only says so (commands.ts).
  const unavailable = () => toast(texts.t("tui.unavailable", { command: texts.t("command.diagnose") }))
  const command = <A extends unknown[]>(name: string, run: (live: Live, ...args: A) => unknown) => (...args: A) =>
    guardAsync(name, () => whenLive(() => live, name, (part) => run(part, ...args), unavailable))
  context.keymap.layer(() => ({
    mode: "global",
    commands: [
      {
        id: "waypoints.jump",
        title: texts.t("tui.command.jump"),
        group: GROUP,
        palette: true,
        slash: { name: "wp", arguments: true },
        run: command("tui.command.jump", (part, input?: string) => withList(input, texts.t("tui.command.jump"), (sessionID, id, number) => part.jumper.jump(sessionID, id, number), true)),
      },
      {
        id: "waypoints.mark",
        title: texts.t("tui.command.mark"),
        group: GROUP,
        palette: true,
        slash: { name: "wp-mark", arguments: true },
        run: command("tui.command.mark", (part, input?: string) => withList(input, texts.t("tui.command.mark"), (sessionID, id) => part.openMark(sessionID, id))),
      },
      {
        id: "waypoints.back",
        title: texts.t("tui.command.back"),
        group: GROUP,
        palette: true,
        run: command("tui.command.back", (part) => {
          const sessionID = part.routed()
          if (sessionID !== undefined && part.shown() !== undefined) return part.jumper.back(sessionID)
        }),
      },
      {
        id: "waypoints.toggle",
        title: texts.t("tui.command.toggle"),
        group: GROUP,
        palette: true,
        run: command("tui.command.toggle", (part) => part.state.toggleGrid()),
      },
      { id: "waypoints.diagnose", title: texts.t("command.diagnose"), group: GROUP, palette: true, run: () => diagnose() },
    ],
  }))
  parts.push("commands")

  const cleanup = () => {
    for (const fn of cleanups.splice(0).reverse()) guard("tui.cleanup", fn, undefined)
  }
  if (missing.length > 0) return cleanup
  guard(
    "tui.setup",
    () => {
      try {
        live = start(context, texts, cleanups, parts, (measured) => (size = measured))
      } catch (error) {
        // Whatever started is stopped: the part hides, and diagnostics names it.
        cleanup()
        throw error
      }
    },
    undefined,
  )
  return cleanup
}

function start(context: Context, texts: Texts, cleanups: (() => void)[], parts: string[], measured: (size: { width: number; rows: number }) => void): Live {
  const state = createTuiState(context.storage)
  const feed = createTuiFeed(context)
  cleanups.push(() => feed.close())

  const [feedState, setFeedState] = createSignal<FeedState>(feed.state(), { equals: false })
  cleanups.push(
    feed.onChange(() =>
      guard(
        "tui.feed",
        () => {
          const now = feed.state()
          setFeedState(now)
          // Only a fresh complete list may drop marks: of messages it no longer has.
          if (now.status === "ready" && now.prunes) void state.prune(now.sessionID, now.existing)
        },
        undefined,
      ),
    ),
  )

  const routed = () =>
    guard(
      "tui.route",
      () => {
        const route = context.ui.router.current()
        return route.type === "session" && typeof route.sessionID === "string" && SAFE_ID.test(route.sessionID) ? route.sessionID : undefined
      },
      undefined,
    )
  const open = (sessionID: string | undefined) => guard("tui.feed", () => feed.open(sessionID), undefined)
  // The routed session's list is kept even while the sidebar is hidden, so `/wp` works there too.
  createRoot((dispose) => {
    cleanups.push(dispose)
    createEffect(() => {
      const sessionID = routed()
      untrack(() => open(sessionID))
    })
  })

  // Refreshed only on the routed session's own events; see REFRESH_EVENTS for why this cannot loop.
  const following = () => {
    const now = feed.state()
    return now.status === "idle" ? undefined : now.sessionID
  }
  for (const type of REFRESH_EVENTS) {
    const off = context.data.on(type as Parameters<Context["data"]["on"]>[0], (event: unknown) =>
      guard(
        "tui.event",
        () => {
          if (eventFor(event, following())) feed.refresh()
        },
        undefined,
      ),
    )
    cleanups.push(off)
  }

  const isChild = (sessionID: string) => guard("tui.session", () => context.data.session.get(sessionID)?.parentID !== undefined, true)
  const shown = () => {
    const now = feedState()
    const sessionID = routed()
    return now.status === "ready" && now.sessionID === sessionID && !isChild(sessionID) ? now : undefined
  }

  const jumper = createJumper({
    // Only for the session being jumped: a switch while its pages load proves nothing about another one.
    model: (sessionID) => {
      const now = feed.state()
      return now.status === "ready" && now.sessionID === sessionID ? now.model : undefined
    },
    routed,
    store: (sessionID) => context.data.session.message.list(sessionID) as readonly StoreMessage[],
    // Not in the typed API: the only undocumented call the part makes, feature-detected and guarded.
    loadAll: (sessionID) => {
      const message = context.data.session.message as unknown as { loadMore?: unknown }
      const loadMore = message.loadMore
      if (typeof loadMore !== "function") return undefined
      return Promise.resolve(loadMore.call(message, sessionID, { all: true })).then(() => undefined)
    },
    dispatch: (id) => context.keymap.dispatch(id),
    toast: (message) => context.ui.toast.show({ message }),
    texts,
    mode: () => context.keymap.mode.current(),
    // Not in the typed API, like `loadMore`: feature-detected and guarded. No function, an answer
    // that is not a boolean or a throw counts as missing, and the jump waits for the layout.
    more: (sessionID) => morePages(context.data.session.message, sessionID),
    // The renderer's own frame counter (OpenTUI's `frameId`): no frame for a while, the rows are laid out.
    settled: () => whenQuiet(() => (context.renderer as unknown as { frameId?: unknown }).frameId, timers),
    delay: (ms) => new Promise<void>((resolve) => void setTimeout(resolve, ms)),
  })

  const openMark = (sessionID: string, id: MessageID) => {
    const now = feed.state()
    if (now.status !== "ready" || now.sessionID !== sessionID) return
    openMarkDialog(context, texts, state, sessionID, now.model, id)
  }

  const app: GridApp = { context, texts, state, feed: feedState, openFeed: (sessionID) => open(sessionID), jumper, openMark, measured }
  cleanups.push(context.ui.slot({ append: "sidebar.content", render: (input: { readonly sessionID: string }) => guard("tui.slot", () => <Grid sessionID={input.sessionID} app={app} />, null) }))
  parts.push("sidebar.content")

  return { feed: feedState, state, jumper, routed, shown, isChild, open, openMark }
}
