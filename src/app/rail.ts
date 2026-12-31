// The strip, in the session's header or at the window's edge: what it shows, the message being read, jumping, going back,
// paging, the keyboard and the square's menu (marks, their names and "Use again").
import { dayOf } from "../dates"
import { popBack, pushBack, type ReadingPoint } from "../model/back"
import { withDays } from "../model/days"
import { MARK_COLORS, markKey, visibleItems } from "../model/marks"
import { cleanName, NAME_MAX } from "../model/names"
import { remembered } from "../model/remember"
import type { MessageID, Model } from "../model/types"
import { clampFocus, MAX_SLOTS, MIN_SLOTS, slotsFor, windowItems, type Gap } from "../model/window"
import type { Feed, FeedDeps } from "../source/feed"
import { isColor } from "../view/colors"
import { EDGE, HEADER, PIECE, squareKey, strip, stripLength, tipKey, type StripActions } from "../view/strip"
import { compactionHelp, type Texts } from "../view/texts"
import type { Ui } from "../view/ui"
import { guard, guardAsync } from "../guard"
import { createJumper } from "./jump"
import type { MarkStore } from "./marks"
import { readSettings, settingsValue } from "./settings"
import type { Ends } from "./ends"
import type { Replies } from "./replies"
import type { Remember } from "./remember"
import type { Reuse } from "./reuse"
import type { Routed, SessionTracker } from "./session"

/** Width of the strip's column at the window's edge. */
const WIDTH = 34
/** Where the strip goes among the header's own controls: before the usage ring (10) and the details (20). */
const ORDER = 5
/** The place the strip hangs from to be in the middle: after those controls, whose width changes. */
const HANG = 30
/** What OpenCode Desktop has around the header, in points: the window's margins, and the space before the side panel. */
const MARGINS = 16
const PANEL_SPACE = 8
/** From that place to the end of the header: with the panel's button, or without it while the panel is open. */
const TAIL = 56
const TAIL_PANEL = 28
/** The ring and the details at their smallest, and what they may take with the ring's figure and a space. */
const CONTROLS = 64
const CONTROLS_MAX = 136
/** What a long title keeps when the strip is beside the controls. */
const TITLE = 260
/** The space the app leaves between two of the header's controls. */
const CONTROL_SPACE = 8
/** How long the square of a message just sent keeps its entrance, in seconds. */
const ARRIVAL_SECONDS = 1.5
/** How long a click on the square that took a gap's place still counts as one more click on the gap, in seconds. */
const LATE_SECONDS = 1.5
/** What the header takes to get its whole width when the side panel closes, in seconds: about 0.2, and some more. */
const GROW_SECONDS = 0.5

export interface RailDeps {
  ui: Ui
  feed: Feed
  session: SessionTracker
  marks: MarkStore
  store: StoreService
  delay: FeedDeps["delay"]
  replies: Replies
  /** Whether the end of the last replies is on screen. */
  ends: Ends
  /** "Use again" in the square's menu. */
  reuse: Reuse
  /** The marked messages, from a compaction line's menu. */
  remember: Remember
}

/** The app's words, numbers, dates and clock, as the views take them. */
export const appTexts = (i18n: I18nService): Texts => ({
  t: (key, args) => i18n.T(key, args),
  number: (n) => i18n.Number(n),
  date: { date: (ms, style) => i18n.Date(ms, style), relativeDay: (days) => i18n.RelativeDay(days) ?? null },
  now: () => Date.now(),
})

/** What one complete list gives the handlers, built once per list so they only look things up. */
interface Lookup {
  sessionID: string
  model: Model
  /** The numbered messages, in order. */
  ids: readonly MessageID[]
}

export type Place = "header" | "edge"
/** The slot that draws it: in the header, beside the app's controls or in the middle. */
type Slot = Place | "center"

/** What the commands and the window ask of the strip. */
export interface Rail {
  /** Where the strip goes now: in the session's header or at the window's edge. */
  place(): Place
  /** Goes to a message of `sessionID`, as a click on its square does; nothing when another session is shown. */
  jump(sessionID: string, id: MessageID): void
  /** Goes back to where the user was before the last jump. */
  back(): void
  /** Puts the keyboard on the square being read, or the first one shown, when the strip is drawn. */
  focus(): void
  /** Stops the jump under way, for good. */
  dispose(): void
}

export function addRail(ctx: WindowContext, deps: RailDeps): Rail {
  const { ui, feed, session, marks, store, replies, ends, reuse, remember } = deps
  const timeline = ctx.GetService("Timeline")
  const layout = guard("rail.layout", () => ctx.GetService("Layout"), undefined)
  const i18n = ctx.GetService("I18n")
  const menu = ctx.GetService("Menu")
  const toaster = ctx.GetService("Toast")
  const redraw = ctx.CreateSignal()
  const fire = () => redraw.Fire()

  const texts = appTexts(i18n)
  const toast = (text: string) => void toaster.Show({ title: text })
  const jumper = createJumper({
    scroll: (sessionID, messageID) => guard("rail.scroll", () => timeline.ScrollToMessage(sessionID, messageID, { highlight: true }) === true, false),
    loaded: (sessionID, messageID) => guard("rail.turns", () => (timeline.Turns(sessionID) ?? []).some((turn) => turn?.messageId === messageID), false),
    active: () => userOf(guard("rail.active", () => timeline.ActiveMessage() ?? undefined, undefined)),
    delay: deps.delay,
    toast,
    texts,
    changed: fire,
  })

  let lookup: Lookup | undefined
  /** The id `ActiveMessageChanged` gave last, and the user message it belongs to. */
  let rawActive: string | undefined
  let activeUser: MessageID | undefined
  let hovering = false
  /** What is open beside the strip: a square's card, by its message, or the text of a gap or a line, by its key. */
  let previewID: string | undefined
  /** A square's menu is open: no preview comes up under it. */
  let menuOpen = false
  /** The focus a gap, the keyboard or a hover set; undefined follows the message being read. */
  let pinned: number | undefined
  /**
   * The page a gap brought: how many squares it has, and where the strip was when the gap was pressed.
   * A column grows and shrinks with the lines of each page, away from that gap, which stays put.
   */
  let page: { from: Gap["id"]; slots: number; bottom: number; used: number; room: number; active: MessageID | undefined } | undefined
  /**
   * The message whose square took the place of the gap just pressed: paging reached the end. The
   * pointer is still there, so clicks that go on are not for the message, until a pause or a move.
   */
  let late: { id: MessageID; timer: { cancel(): void } | undefined } | undefined
  const settle = () => {
    guard("rail.late", () => late?.timer?.cancel(), undefined)
    late = undefined
  }
  const expectLate = (id: MessageID) => {
    settle()
    const timer = guard("rail.late", () => deps.delay(LATE_SECONDS, () => (late = undefined)), undefined)
    if (timer) late = { id, timer }
  }
  /** Back to the squares around the message being read. */
  const unpin = () => {
    pinned = page = undefined
    settle()
  }
  let cursor: MessageID | undefined
  let onlyMarked = false
  /** What the last drawing showed, for the handlers: its session, its squares and their keys. */
  let drawn = { key: "", focus: 0, slots: 9, order: [] as readonly MessageID[], shown: new Map<MessageID, string>(), bottom: 0, used: 0, room: 0 }
  /** The last render drew the strip. */
  let visible = false
  /** The app took the slot in the header. */
  let heads = false
  /** The app took the place the strip hangs from to be in the middle, and would say if it had tabs down the left side. */
  let hangs = false
  /** It has them: they take part of the window, and the app does not tell how much. */
  let tabs = false
  /** For the header `key` tells apart: a whole strip was drawn there, and one did not fit. */
  let fit = { key: "", whole: false, short: false }
  /** The session whose side panel was open when the header was drawn last. */
  let paneled: string | undefined
  /** The wait for the header to get its whole width after that panel closes. */
  let growing: { cancel(): void } | undefined
  /** The window's width as `window.right` last had it, in points. */
  let wide = 0
  /** Where the strip was drawn last. */
  let last: Slot | undefined
  /** How many times it changed place: a drawing from before a change is never shown again. */
  let moves = 0
  const stacks = new Map<string, readonly ReadingPoint[]>()
  /** The numbered messages of the last complete list, to tell which messages a new list brings. */
  let known: { sessionID: string; ids: ReadonlySet<MessageID> } | undefined
  /** Messages a list of the same session brought just now: their squares come in animated. */
  let arriving: readonly MessageID[] = []
  let forget: { cancel(): void } | undefined
  const stopArrival = () => {
    arriving = []
    guard("rail.arrival", () => forget?.cancel(), undefined)
    forget = undefined
  }

  /** The numbered question `id` is, or the one the reply `id` answers when the app has both loaded. */
  const userOf = (id: string | undefined) => {
    if (id === undefined || lookup === undefined) return undefined
    if (lookup.model.numbers.has(id)) return id
    const question = replies.questionOf(id)
    return question !== undefined && lookup.model.numbers.has(question) ? question : undefined
  }
  /**
   * The message just sent, until its reply says where it ends or the reader leaves the end. The app
   * reads the message at the top of the screen, and right after a send that is still the reply before.
   * `reached`: the end of that reply has been on screen since, so its going below is the reader's doing.
   */
  let sent: { id: MessageID; number: number; raw: string | undefined; reached: boolean } | undefined
  /** The message of the last jump, until the reader moves: at the end there may be no room to put it at the top. */
  let jumped: MessageID | undefined
  const numberOf = (id: MessageID | undefined) => (id === undefined ? undefined : lookup?.model.numbers.get(id))
  /** The last message and the one before it. */
  const lastTwo = () => ({ last: lookup?.ids.at(-1), before: lookup?.ids.at(-2) })
  /**
   * The end of the conversation is on screen: the end of the last reply or, while the last message has
   * none, of the reply before.
   */
  const atEnd = () => {
    const { last, before } = lastTwo()
    if (last === undefined) return false
    const where = ends.of(last)
    if (where !== undefined) return where === "seen"
    return before !== undefined && ends.of(before) === "seen"
  }
  /** The user message to show as being read: the last one at the end of the conversation, or the one at the top of the screen. */
  const reading = (): MessageID | undefined => {
    // No list for a moment (a failed refresh): nothing is shown, and the message just sent is kept.
    if (lookup === undefined) return undefined
    const base = userOf(rawActive)
    const { last, before } = lastTwo()
    const where = before === undefined ? undefined : ends.of(before)
    if (sent !== undefined && where === "seen") sent.reached = true
    if (last !== undefined && atEnd()) {
      // What is after the message at the top is on screen too.
      const target = numberOf(jumped)
      return target !== undefined && target >= (numberOf(base) ?? Infinity) ? jumped : last
    }
    if (sent !== undefined && numberOf(sent.id) === sent.number && ends.of(sent.id) === undefined) {
      if (!(sent.reached && where === "below")) {
        if (rawActive === sent.raw) return sent.id
        const at = numberOf(base)
        if (at === undefined || at === sent.number || at === sent.number - 1) return sent.id
      }
    }
    sent = undefined
    return base
  }
  const shownSession = (): (Routed & { key: string }) | undefined => {
    const current = session.current()
    return current && lookup?.sessionID === current.id ? { ...current, key: markKey(current.server, current.id) } : undefined
  }

  feed.onChange(() =>
    guard(
      "rail.feed",
      () => {
        const state = feed.state()
        const current = session.current()
        if (state.status === "ready" && state.sessionID === current?.id) {
          const ids: MessageID[] = []
          for (const item of state.model.items) if (item.kind === "waypoint") ids[item.number - 1] = item.id
          lookup = { sessionID: state.sessionID, model: state.model, ids }
          ends.watch(ids.slice(-2))
          // Only a later list of the same session brings arrivals: never the first one, another session's or a reload.
          const before = known?.sessionID === state.sessionID ? known.ids : undefined
          const brought = before ? ids.filter((id) => id !== undefined && !before.has(id)) : []
          known = { sessionID: state.sessionID, ids: new Set(ids) }
          if (brought.length > 0) {
            stopArrival()
            arriving = brought
            const newest = brought.reduce((last, id) => ((state.model.numbers.get(id) ?? 0) > (state.model.numbers.get(last) ?? 0) ? id : last))
            const number = state.model.numbers.get(newest)
            if (number !== undefined) sent = { id: newest, number, raw: rawActive, reached: false }
            jumped = undefined
            forget = guard("rail.arrival", () => deps.delay(ARRIVAL_SECONDS, () => guard("rail.arrival", () => ((arriving = []), (forget = undefined), fire()), undefined)), undefined)
          }
        } else lookup = undefined
        activeUser = reading()
        fire()
      },
      undefined,
    ),
  )
  session.onChange(() => {
    jumper.cancel()
    stopArrival()
    known = undefined
    previewID = undefined
    menuOpen = false
    sent = jumped = undefined
    lookup = activeUser = cursor = undefined
    unpin()
    onlyMarked = false
    fire()
  })
  /** Shows the message being read now, when it changed: one map lookup. */
  const follow = () => {
    const next = reading()
    if (next === activeUser) return
    if (!hovering) unpin()
    else if (pinned === undefined) pinned = drawn.focus
    activeUser = next
    fire()
  }
  // Every ~17 ms while the conversation scrolls: one map lookup, and a redraw only when the message changes.
  timeline.ActiveMessageChanged.Connect((id) =>
    guard(
      "rail.active",
      () => {
        const next = typeof id === "string" ? id : undefined
        if (next !== rawActive) {
          rawActive = next
          if (jumper.seeking() === undefined) jumped = undefined
          // Another message at the top, not one of the last two: is the end that was on screen still there?
          const { last, before } = lastTwo()
          const base = userOf(next)
          const near = base !== undefined && (base === last || base === before)
          if (!near && [last, before].some((each) => each !== undefined && ends.of(each) === "seen")) ends.ask()
        }
        follow()
      },
      undefined,
    ),
  )
  ends.onChange(() => {
    if (jumper.seeking() === undefined && !atEnd()) jumped = undefined
    follow()
  })
  // The app loaded or dropped part of the conversation: the reply being read may now have its question.
  replies.onChange(() => guard("rail.replies", () => {
    follow()
    fire()
  }, undefined))
  rawActive = guard("rail.active", () => timeline.ActiveMessage() ?? undefined, undefined)
  marks.onChange(fire)
  guard("rail.settings", () => settingsValue(store).Changed.Connect(() => fire()), undefined)
  guard("rail.language", () => i18n.Changed.Connect(() => fire()), undefined)

  /** Jumps to a numbered message, remembering where the user was reading. */
  function jumpTo(id: MessageID) {
    const shown = shownSession()
    const number = lookup?.model.numbers.get(id)
    if (!shown || number === undefined) return
    if (id !== activeUser) stacks.set(shown.key, pushBack(stacks.get(shown.key) ?? [], activeUser ? { kind: "message", messageID: activeUser } : { kind: "end" }))
    jumped = id
    jumper.jump(shown.id, id, number, lookup?.ids[number - 2])
    follow()
    fire()
  }

  function back() {
    const shown = shownSession()
    if (!shown || !lookup) return
    const { point, rest } = popBack(stacks.get(shown.key) ?? [])
    stacks.set(shown.key, rest)
    jumper.cancel()
    if (!point) return fire()
    const id = point.kind === "end" ? lookup.ids[lookup.ids.length - 1] : point.messageID
    const number = id === undefined ? undefined : lookup.model.numbers.get(id)
    if (id === undefined || number === undefined) toast(texts.t("back.failed"))
    else {
      jumped = id
      jumper.jump(shown.id, id, number, lookup.ids[number - 2])
      follow()
    }
    fire()
  }

  function key(name: string) {
    const order = drawn.order
    if (order.length === 0) return
    const start = [cursor, activeUser].map((id) => (id === undefined ? -1 : order.indexOf(id))).find((index) => index >= 0) ?? order.length - 1
    const index = name === "ArrowUp" || name === "ArrowLeft" ? start - 1 : name === "ArrowDown" || name === "ArrowRight" ? start + 1 : name === "Home" ? 0 : name === "End" ? order.length - 1 : start
    cursor = order[Math.max(0, Math.min(order.length - 1, index))]
    if (name === "Enter" && cursor !== undefined) return jumpTo(cursor)
    // The window moves only when the cursor leaves it.
    if (cursor !== undefined && !drawn.shown.has(cursor)) {
      unpin()
      pinned = clampFocus(order.length, drawn.slots, order.indexOf(cursor))
    }
    fire()
  }

  /** Asks for the name of a mark and saves it; cancelling changes nothing. */
  async function askName(dialog: DialogService, key: string, id: MessageID, number: number) {
    const typed = await dialog.PromptAsync({
      title: texts.t("name.title", { number: texts.number(number) }),
      body: texts.t("name.body", { max: texts.number(NAME_MAX) }),
      initial: marks.names(key)[id] ?? "",
      confirmLabel: texts.t("name.save"),
      cancelLabel: texts.t("name.cancel"),
    })
    if (typeof typed !== "string" || marks.setName(key, id, typed)) return
    // Nothing is lost when no name was wanted and the mark is gone.
    if (cleanName(typed) !== "" || marks.of(key).marks[id] !== undefined) toast(texts.t("name.failed"))
  }

  /** Opens a menu of the strip and gives the row picked. No card is open meanwhile. */
  async function pick(spec: Parameters<typeof menu.OpenAsync>[0]) {
    menuOpen = true
    try {
      return await menu.OpenAsync(spec)
    } finally {
      menuOpen = false
    }
  }
  /** The popup can take the pointer without sending a leave to what is under it. */
  const closeCard = () => {
    if (previewID === undefined) return
    previewID = undefined
    fire()
  }

  /** The menu of a compaction line: to remind the agent of what was marked before it. */
  async function openLineMenu(id: MessageID, x: number, y: number) {
    const shown = shownSession()
    const line = lookup?.model.items.find((item) => item.kind === "compaction" && item.id === id)
    if (!shown || line?.kind !== "compaction") return
    closeCard()
    const count = remember.count(shown.id, id)
    const picked = await pick({
      x,
      y,
      items: [
        { id: "when", title: compactionHelp(texts, line), enabled: false },
        { kind: "separator" },
        { id: "remember", title: texts.t("menu.remember", { count: texts.number(count) }), enabled: count > 0 },
      ],
    })
    if (picked === "remember") remember.run(shown.id, id)
  }

  async function openMenu(id: MessageID, x: number, y: number) {
    const shown = shownSession()
    const number = lookup?.model.numbers.get(id)
    if (!shown || number === undefined) return
    closeCard()
    const current = marks.of(shown.key).marks[id]
    // Asked for here: without it only the name's row is off.
    const dialog = guard("rail.name", () => {
      const service = ctx.GetService("Dialog")
      return typeof service.PromptAsync === "function" ? service : undefined
    }, undefined)
    // Read from the drawn list only: the message's text is fetched when the row is picked.
    const again = reuse.state(shown.id, id)
    const picked = await pick({
      x,
      y,
      items: [
        { id: "number", title: texts.t("menu.number", { number: texts.number(number) }), enabled: false },
        { kind: "separator" },
        { id: "mark", title: texts.t("mark.submenu"), children: MARK_COLORS.map((color) => ({ id: `mark:${color}`, title: texts.t(`mark.${color}`), checked: current === color })) },
        { id: "name", title: texts.t(marks.names(shown.key)[id] === undefined ? "name.add" : "name.change"), enabled: current !== undefined && dialog !== undefined },
        { id: "unmark", title: texts.t("mark.remove"), enabled: current !== undefined },
        { kind: "separator" },
        { id: "reuse", title: texts.t(again === "ready-without-files" ? "menu.reuse.files" : "menu.reuse"), enabled: again !== "unavailable" },
      ],
    })
    // Only in the session the menu was opened on: `run` does nothing once another one is routed,
    // and checks the composer again before inserting anything.
    if (picked === "reuse") return reuse.run(shown.id, id)
    // The key was taken before the menu opened: a mark goes to its own session even after a switch.
    if (picked === "name") return dialog && askName(dialog, shown.key, id, number)
    if (picked === "unmark") marks.set(shown.key, id, undefined)
    else if (typeof picked === "string" && picked.startsWith("mark:") && isColor(picked.slice(5))) marks.set(shown.key, id, picked.slice(5) as (typeof MARK_COLORS)[number])
  }

  const actions: StripActions = {
    jump: (id) => guard("rail.jump", () => (late?.id === id ? expectLate(id) : jumpTo(id)), undefined),
    menu: (id, x, y) => guardAsync("rail.menu", () => openMenu(id, x, y)),
    lineMenu: (id, x, y) => guardAsync("rail.menu", () => openLineMenu(id, x, y)),
    page: (target, from) =>
      guard("rail.page", () => {
        // Its text goes with the press: it would cover the conversation while the user pages on.
        previewID = undefined
        const { order, slots } = drawn
        pinned = clampFocus(order.length, slots, target)
        // The first or the last page: the gap is gone, and the second or the last but one is there.
        const taken = pinned === clampFocus(order.length, slots, from === "head" ? 0 : order.length) ? order[from === "head" ? 1 : order.length - 2] : undefined
        if (taken !== undefined) expectLate(taken)
        page = { from, slots: drawn.slots, bottom: drawn.bottom, used: drawn.used, room: drawn.room, active: activeUser }
        fire()
      }, undefined),
    back: () => guard("rail.back", back, undefined),
    filter: () =>
      guard("rail.filter", () => {
        onlyMarked = !onlyMarked
        cursor = undefined
        unpin()
        fire()
      }, undefined),
    hover: (inside) =>
      guard("rail.hover", () => {
        hovering = inside
        if (inside) return
        settle()
        previewID = undefined
        // The squares are small and easy to leave by accident: a page stays until the reader moves on.
        if (!page || page.active !== activeUser) unpin()
        fire()
      }, undefined),
    // Redraw even when the reading position stays put: Desktop needs a fresh tree
    // to show the rich tooltip. A late leave must not close the next square's card.
    previewHover: (id, inside) => guard("rail.preview", () => {
      // The pointer left that square, or is on another.
      if (late && inside !== (late.id === id)) settle()
      if (inside ? menuOpen : previewID !== id) return
      previewID = inside ? id : undefined
      fire()
    }, undefined),
    key: (name) => guard("rail.key", () => key(name), undefined),
  }

  /**
   * In the session's header when the app can: only one of the two slots ever draws. A narrow window has
   * another header, with no room for plugins. Read inside a render, `Narrow` draws again when it changes.
   */
  const place = (): Place => (heads && guard("rail.narrow", () => layout?.Narrow() === false, false) ? "header" : "edge")

  /** The header's width and how far its last slot is from its end, when the app gives what it takes to know them. */
  const measure = () =>
    guard(
      "rail.measure",
      () => {
        if (!hangs || tabs || !layout || !(wide > 0)) return undefined
        const open = layout.RegionOpen()
        const panel = open ? layout.SideWidth() + PANEL_SPACE : 0
        const width = wide - MARGINS - panel
        return Number.isFinite(width) ? { width, tail: open ? TAIL_PANEL : TAIL } : undefined
      },
      undefined,
    )
  /** The longest the strip gets in the header with `slots` squares and gaps. */
  const longest = (slots: number) => 2 * (HEADER.end + HEADER.apart + (HEADER.piece ?? 0)) + slots * (HEADER.square + HEADER.space) - HEADER.space
  /** What the side panel takes of the window, as text; empty when it is closed or the app does not say. */
  const panelWidth = () => guard("rail.panel", () => (layout?.RegionOpen() ? String(layout.SideWidth()) : ""), "")
  /**
   * Whether the strip goes short in the header `key` tells apart. The app says `compact` for what it drew
   * last: once the strip is short, the title fits and it no longer does. Growing back then would start all
   * over, for ever, so a whole strip that did not fit stays short until the header changes. What the app says
   * before a whole one was drawn there is about the header before. A panel that closes gives its room back
   * little by little, and what did not fit meanwhile is asked once more at the end (`grow`).
   */
  function short(compact: boolean, key: string): boolean {
    if (fit.key !== key) fit = { key, whole: false, short: false }
    if (!compact) fit.whole = true
    else if (fit.whole) fit.short = true
    return compact || fit.short
  }
  /** Sees the side panel of `sessionId` close, and asks again whether a whole strip fits once the header has grown. */
  function grow(sessionId: string) {
    const open = panelWidth() !== ""
    const closed = !open && paneled === sessionId
    paneled = open ? sessionId : undefined
    if (!closed && !open) return
    growing?.cancel()
    growing = undefined
    if (!closed) return
    growing = guard(
      "rail.grow",
      () =>
        deps.delay(GROW_SECONDS, () =>
          guard(
            "rail.grow",
            () => {
              growing = undefined
              if (!fit.short || !fit.key.startsWith(`${sessionId}:`)) return
              fit = { key: fit.key, whole: false, short: false }
              fire()
            },
            undefined,
          ),
        ),
      undefined,
    )
  }
  /**
   * How the strip goes in the header. In the middle, `room` is what it keeps free there, so the title ends
   * before it; `compact` says the title needs that room, and then the strip goes beside the controls.
   */
  function arrange(said: boolean, sessionId: unknown): { at: "header" | "center"; slots: number; room: number; middle: number } {
    const header = measure()
    grow(String(sessionId))
    const compact = short(said, `${String(sessionId)}:${wide}:${tabs}:${header ? `${header.width}:${header.tail}` : panelWidth()}`)
    const beside = { at: "header" as const, slots: compact ? MIN_SLOTS : MAX_SLOTS, room: 0, middle: 0 }
    if (!header) return beside
    const middle = header.width / 2 - header.tail
    const half = longest(MAX_SLOTS) / 2
    if (!compact && middle - half >= CONTROLS_MAX) return { at: "center", slots: MAX_SLOTS, room: middle + half - CONTROLS, middle }
    if (compact) beside.slots = slotsFor(header.width - header.tail - CONTROLS - TITLE - longest(0), HEADER.square + HEADER.space)
    return beside
  }

  /**
   * The strip's nodes and how far above the bottom of its column they go. `room` is the height of that
   * column or, in the header, how many squares it has place for.
   */
  function draw(shown: Routed & { key: string }, model: Model, at: Slot, room: number, motion: boolean) {
    const look = at === "edge" ? EDGE : HEADER
    // Another height, or a header with more or less place: the strip is placed anew.
    const held = page && page.room === room ? page : undefined
    const slots = held?.slots ?? (at !== "edge" ? room : slotsFor(room, look.square + look.space))
    const book = marks.of(shown.key)
    const hasMarks = Object.keys(book.marks).length > 0
    if (!hasMarks) onlyMarked = false
    const items = visibleItems(model, book, onlyMarked)
    const order: MessageID[] = []
    const times: number[] = []
    for (const item of items) if (item.kind === "waypoint") order.push(item.id), times.push(item.created)
    const reading = activeUser === undefined ? -1 : order.indexOf(activeUser)
    const rows = withDays(items, dayOf)
    const cut = (n: number) => {
      const at = clampFocus(order.length, n, pinned ?? (reading >= 0 ? reading : order.length - 1))
      return { n, focus: at, entries: windowItems(rows, at, n, book.marks) }
    }
    // Lines take room of their own: fewer slots until ↩, the list and ★ fit the column. Not while
    // paging, which would move the gaps: the column has room to spare for them.
    let fitted = cut(slots)
    while (at === "edge" && !held && fitted.n > MIN_SLOTS && stripLength(fitted.entries, look) > room) fitted = cut(fitted.n - 1)
    const { focus, entries } = fitted
    const keys = new Map<MessageID, string>()
    entries.forEach((entry, index) => void (entry.kind === "waypoint" && keys.set(entry.id, squareKey(entry.id, index))))
    const used = stripLength(entries, look)
    // Paging up holds the top of the strip, where that gap is, and paging down its foot.
    const bottom = !held ? (room - used) / 2 : held.from === "tail" ? held.bottom : held.bottom + held.used - used
    drawn = { key: shown.key, focus, slots: fitted.n, order, shown: keys, bottom, used, room }
    if (previewID && !keys.has(previewID) && !entries.some((entry, index) => tipKey(entry, index) === previewID)) previewID = undefined
    const names = marks.names(shown.key)
    const recalls = new Set<MessageID>()
    if (hasMarks) for (const entry of entries) if (entry.kind === "compaction" && entry.status === "completed" && remembered(model, book, names, entry.id).messages.length > 0) recalls.add(entry.id)
    const severalDays = times.length > 1 && dayOf(times[0]!) !== dayOf(times[times.length - 1]!)
    const content = strip(
      ui,
      texts,
      {
        entries,
        ...(previewID ? { preview: { id: previewID, reply: replies.previewOf(previewID) } } : {}),
        ...(activeUser !== undefined ? { activeID: activeUser } : {}),
        ...(cursor !== undefined ? { cursorID: cursor } : {}),
        marks: book,
        names,
        recalls,
        onlyMarked,
        hasMarks,
        canGoBack: (stacks.get(shown.key)?.length ?? 0) > 0,
        severalDays,
        ...(jumper.seeking() !== undefined ? { seeking: jumper.seeking() } : {}),
        ...(motion && arriving.length > 0 ? { arriving } : {}),
      },
      actions,
      look,
    )
    return { content, bottom, used }
  }

  /** The session to draw: not with the setting off, no routed session or another one, a list not complete or fewer than two messages. */
  const ready = (sessionId: unknown) => {
    if (!readSettings(store).strip) return undefined
    const shown = shownSession()
    return shown && sessionId === shown.id && lookup && lookup.model.count >= 2 ? { shown, model: lookup.model } : undefined
  }

  /**
   * What the slot at `at` shows, when the strip goes there. `room` is the column's height or how many squares
   * fit, and `middle` how far the middle of the header is from the place the strip hangs from.
   */
  function render(at: Slot, view: View, sessionId: unknown, room: number, middle = 0): UiNode | null {
    visible = false
    if (last !== at) {
      // The squares under the pointer went with the other slot: their leave may never come.
      last = at
      moves++
      hovering = false
      previewID = undefined
      unpin()
    }
    const now = ready(sessionId)
    if (!now) return null
    const { shown, model } = now
    // Reduced motion, from the system, the app or a flag: no entrance and nothing slides.
    const motion = view?.reducedMotion !== true
    const node = view.Memo("strip", `${redraw.Version()}:${at}:${room}:${middle}:${moves}:${motion}:${shown.key}`, () => {
      const { content, bottom, used } = draw(shown, model, at, room, motion)
      if (at === "header") return content
      // Nothing in the row of controls, not even the space after the one before.
      if (at === "center") return ui.box({ key: "middle", w: 0, h: PIECE, ml: -CONTROL_SPACE }, [ui.box({ w: used, h: PIECE, pin: { top: 0, right: middle - used / 2 } }, [content])])
      return ui.box({ key: "rail", w: WIDTH, h: "full" }, [ui.box({ w: EDGE.square, pin: { left: (WIDTH - EDGE.square) / 2, bottom } }, [content])])
    })
    visible = node !== null && node !== undefined
    return node
  }

  ctx.AddSlot({
    id: "strip",
    at: "window.right",
    render: (view, props) =>
      guard(
        "rail.render",
        () => {
          const { width, height } = props ?? {}
          const next = typeof width === "number" && Number.isFinite(width) ? width : 0
          if (next !== wide) {
            wide = next
            fire()
          }
          return place() === "edge" ? render("edge", view, props?.sessionId, typeof height === "number" && Number.isFinite(height) ? height : 0) : null
        },
        null,
      ),
  })
  guard(
    "rail.header",
    () => {
      ctx.AddSlot({
        id: "header",
        at: "session.header",
        order: ORDER,
        // `compact`: the session's title does not fit beside what the header has.
        render: (view, props) =>
          guard(
            "rail.render",
            () => {
              if (place() !== "header") return null
              redraw.Version()
              const { at, slots, room } = arrange(props?.compact === true, props?.sessionId)
              if (at === "header") return render("header", view, props?.sessionId, slots)
              return ready(props?.sessionId) ? ui.box({ key: "room", w: room, h: PIECE }) : null
            },
            null,
          ),
      })
      heads = true
    },
    undefined,
  )
  guard(
    "rail.center",
    () => {
      if (!heads) return
      // Drawn only with the tabs down the left side.
      ctx.AddSlot({
        id: "tabs",
        at: "sidebar.footer",
        render: () =>
          guard(
            "rail.tabs",
            () => {
              if (!tabs) {
                tabs = true
                fire()
              }
              return null
            },
            null,
          ),
      })
      ctx.AddSlot({
        id: "center",
        at: "session.header",
        order: HANG,
        render: (view, props) =>
          guard(
            "rail.render",
            () => {
              if (place() !== "header") return null
              redraw.Version()
              const { at, slots, middle } = arrange(props?.compact === true, props?.sessionId)
              return at === "center" ? render("center", view, props?.sessionId, slots, middle) : null
            },
            null,
          ),
      })
      hangs = true
    },
    undefined,
  )

  return {
    place,
    jump(sessionID, id) {
      if (shownSession()?.id === sessionID) jumpTo(id)
    },
    back,
    focus() {
      const shown = shownSession()
      if (!visible || !layout || !shown || drawn.key !== shown.key || !readSettings(store).strip) return
      const id = activeUser !== undefined && drawn.shown.has(activeUser) ? activeUser : drawn.shown.keys().next().value
      const key = id === undefined ? undefined : drawn.shown.get(id)
      if (id === undefined || key === undefined) return
      // The strip draws the keyboard's ring itself, and the list's keys start from it.
      cursor = id
      fire()
      layout.Focus(key)
    },
    dispose: () => {
      settle()
      jumper.cancel()
      stopArrival()
    },
  }
}
