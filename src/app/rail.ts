// The strip, beside the conversation or at the window's edge: what it shows, the message being read, jumping, going back,
// paging, the keyboard and the square's menu (marks, their names and "Use again").
import { dayOf } from "../dates"
import { popBack, pushBack, type ReadingPoint } from "../model/back"
import { withDays } from "../model/days"
import { MARK_COLORS, markKey, visibleItems } from "../model/marks"
import { cleanName, NAME_MAX } from "../model/names"
import type { MessageID, Model } from "../model/types"
import { clampFocus, MIN_SLOTS, slotsFor, windowItems, type Gap } from "../model/window"
import type { Feed, FeedDeps } from "../source/feed"
import { isColor } from "../view/colors"
import { EDGE, INSIDE, SPACE, squareKey, strip, stripHeight, tipKey, type Look, type StripActions } from "../view/strip"
import type { Texts } from "../view/texts"
import type { Ui } from "../view/ui"
import { guard, guardAsync } from "../guard"
import { createJumper } from "./jump"
import type { MarkStore } from "./marks"
import { INSIDE_LEFT, insideRoom, lift, supportsInside, type Waiting } from "./place"
import { readSettings, settingsValue } from "./settings"
import type { Replies } from "./replies"
import type { Reuse } from "./reuse"
import type { Routed, SessionTracker } from "./session"

/** Width of the strip's column at the window's edge. */
const WIDTH = 34
/** How long the square of a message just sent keeps its entrance, in seconds. */
const ARRIVAL_SECONDS = 1.5
/** How long a click on the square that took a gap's place still counts as one more click on the gap, in seconds. */
const LATE_SECONDS = 1.5

export interface RailDeps {
  ui: Ui
  feed: Feed
  session: SessionTracker
  marks: MarkStore
  store: StoreService
  delay: FeedDeps["delay"]
  replies: Replies
  /** "Use again" in the square's menu. */
  reuse: Reuse
}

/** What one complete list gives the handlers, built once per list so they only look things up. */
interface Lookup {
  sessionID: string
  model: Model
  /** The numbered messages, in order. */
  ids: readonly MessageID[]
}

export type Place = "conversation" | "edge"

/** What the commands and the window ask of the strip. */
export interface Rail {
  /** Where the strip goes now: in the conversation's margin or at the window's edge. */
  place(): Place
  /** Goes back to where the user was before the last jump. */
  back(): void
  /** Puts the keyboard on the square being read, or the first one shown, when the strip is drawn. */
  focus(): void
  /** Stops the jump under way, for good. */
  dispose(): void
}

export function addRail(ctx: WindowContext, deps: RailDeps): Rail {
  const { ui, feed, session, marks, store, replies, reuse } = deps
  const timeline = ctx.GetService("Timeline")
  const layout = guard("rail.layout", () => ctx.GetService("Layout"), undefined)
  const i18n = ctx.GetService("I18n")
  const menu = ctx.GetService("Menu")
  const toaster = ctx.GetService("Toast")
  const redraw = ctx.CreateSignal()
  const fire = () => redraw.Fire()

  const texts: Texts = {
    t: (key, args) => i18n.T(key, args),
    number: (n) => i18n.Number(n),
    date: { date: (ms, style) => i18n.Date(ms, style), relativeDay: (days) => i18n.RelativeDay(days) ?? null },
    now: () => Date.now(),
  }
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
   * The strip grows and shrinks with the lines of each page, away from that gap, which stays put.
   */
  let page: { from: Gap["id"]; slots: number; bottom: number; used: number; room: number; card: Waiting; active: MessageID | undefined } | undefined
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
  let drawn = { key: "", focus: 0, slots: 9, order: [] as readonly MessageID[], shown: new Map<MessageID, string>(), bottom: 0, used: 0, card: undefined as Waiting }
  /** The last render drew the strip. */
  let visible = false
  /** The app took the slot in the conversation. */
  let hangs = false
  /** The height `window.right` last had, in points; the slot in the conversation is not told one. */
  let room = 0
  /** Where the strip was drawn last. */
  let last: Place | undefined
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
   * The message just sent, and what the app read when it came. The app reads the message at the top
   * of the screen, and right after a send that is still the reply before: the new message stays
   * selected until the reader scrolls back past the message before it.
   */
  let sent: { id: MessageID; number: number; raw: string | undefined } | undefined
  /** The user message to show as being read. */
  const reading = (): MessageID | undefined => {
    // No list for a moment (a failed refresh): nothing is shown, and the message just sent is kept.
    if (lookup === undefined) return undefined
    const base = userOf(rawActive)
    if (sent !== undefined && lookup?.model.numbers.get(sent.id) === sent.number) {
      if (rawActive === sent.raw) return sent.id
      const at = base === undefined ? undefined : lookup.model.numbers.get(base)
      if (at === undefined || at === sent.number || at === sent.number - 1) return sent.id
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
          // Only a later list of the same session brings arrivals: never the first one, another session's or a reload.
          const before = known?.sessionID === state.sessionID ? known.ids : undefined
          const brought = before ? ids.filter((id) => id !== undefined && !before.has(id)) : []
          known = { sessionID: state.sessionID, ids: new Set(ids) }
          if (brought.length > 0) {
            stopArrival()
            arriving = brought
            const newest = brought.reduce((last, id) => ((state.model.numbers.get(id) ?? 0) > (state.model.numbers.get(last) ?? 0) ? id : last))
            const number = state.model.numbers.get(newest)
            if (number !== undefined) sent = { id: newest, number, raw: rawActive }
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
    sent = undefined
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
        rawActive = typeof id === "string" ? id : undefined
        follow()
      },
      undefined,
    ),
  )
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
    jumper.jump(shown.id, id, number, lookup?.ids[number - 2])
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
    else jumper.jump(shown.id, id, number, lookup.ids[number - 2])
    fire()
  }

  function key(name: string) {
    const order = drawn.order
    if (order.length === 0) return
    const start = [cursor, activeUser].map((id) => (id === undefined ? -1 : order.indexOf(id))).find((index) => index >= 0) ?? order.length - 1
    const index = name === "ArrowUp" ? start - 1 : name === "ArrowDown" ? start + 1 : name === "Home" ? 0 : name === "End" ? order.length - 1 : start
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

  async function openMenu(id: MessageID, x: number, y: number) {
    const shown = shownSession()
    const number = lookup?.model.numbers.get(id)
    if (!shown || number === undefined) return
    // The popup can take the pointer without sending a leave to its square.
    if (previewID !== undefined) {
      previewID = undefined
      fire()
    }
    const current = marks.of(shown.key).marks[id]
    // Asked for here: without it only the name's row is off.
    const dialog = guard("rail.name", () => {
      const service = ctx.GetService("Dialog")
      return typeof service.PromptAsync === "function" ? service : undefined
    }, undefined)
    // Read from the drawn list only: the message's text is fetched when the row is picked.
    const again = reuse.state(shown.id, id)
    const spec: Parameters<typeof menu.OpenAsync>[0] = {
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
    }
    let picked: Awaited<ReturnType<typeof menu.OpenAsync>>
    menuOpen = true
    try {
      picked = await menu.OpenAsync(spec)
    } finally {
      menuOpen = false
    }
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
    page: (target, from) =>
      guard("rail.page", () => {
        // Its text goes with the press: it would cover the conversation while the user pages on.
        previewID = undefined
        const { order, slots } = drawn
        pinned = clampFocus(order.length, slots, target)
        // The first or the last page: the gap is gone, and the second or the last but one is there.
        const taken = pinned === clampFocus(order.length, slots, from === "head" ? 0 : order.length) ? order[from === "head" ? 1 : order.length - 2] : undefined
        if (taken !== undefined) expectLate(taken)
        page = { from, slots: drawn.slots, bottom: drawn.bottom, used: drawn.used, room, card: drawn.card, active: activeUser }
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
   * Beside the conversation when the app can: only one of the two slots ever draws. A narrow window has
   * no margin beside the text. Read inside a render, `Narrow` draws again when it changes.
   */
  const place = (): Place =>
    hangs && room > 0 && guard("rail.narrow", () => layout?.Narrow() === false, false) ? "conversation" : "edge"

  /**
   * What the agent waits for: its card takes the composer's place and can be much higher. Read inside
   * a render, it draws again when it changes.
   */
  const waiting = (): Waiting => {
    const status = guard("rail.waiting", () => ctx.GetService("Sessions").Routed()?.status, undefined)
    return status === "waiting-question" ? "question" : status === "waiting-permission" ? "permission" : undefined
  }

  /** The strip's nodes for a column `height` points high, and how far above its bottom they go; `rest` says it for a height taken. */
  function draw(shown: Routed & { key: string }, model: Model, height: number, motion: boolean, look: Look, card: Waiting, rest: (used: number) => number) {
    // Another height, or the agent's card: the strip is placed anew.
    const held = page && page.room === room && page.card === card ? page : undefined
    const slots = held?.slots ?? slotsFor(height, look.square + SPACE)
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
    while (!held && fitted.n > MIN_SLOTS && stripHeight(fitted.entries, look) > height) fitted = cut(fitted.n - 1)
    const { focus, entries } = fitted
    const keys = new Map<MessageID, string>()
    entries.forEach((entry, index) => void (entry.kind === "waypoint" && keys.set(entry.id, squareKey(entry.id, index))))
    const used = stripHeight(entries, look)
    // Paging up holds the top of the strip, where that gap is, and paging down its foot.
    const bottom = !held ? rest(used) : held.from === "tail" ? held.bottom : held.bottom + held.used - used
    drawn = { key: shown.key, focus, slots: fitted.n, order, shown: keys, bottom, used, card }
    if (previewID && !keys.has(previewID) && !entries.some((entry, index) => tipKey(entry, index) === previewID)) previewID = undefined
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
        names: marks.names(shown.key),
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
    return { content, bottom }
  }

  /** What the slot at `at` shows; nothing, so it takes no room, when the strip goes in the other one. */
  function render(at: Place, view: View, sessionId: unknown): UiNode | null {
    if (place() !== at) return null
    visible = false
    if (last !== at) {
      // The squares under the pointer went with the other slot: their leave may never come.
      last = at
      moves++
      hovering = false
      previewID = undefined
      unpin()
    }
    // Setting off, no routed session or another one, list not complete, fewer than two.
    if (!readSettings(store).strip) return null
    const shown = shownSession()
    if (!shown || sessionId !== shown.id || !lookup || lookup.model.count < 2) return null
    const model = lookup.model
    // Reduced motion, from the system, the app or a flag: no entrance and nothing slides.
    const motion = view?.reducedMotion !== true
    const card = at === "conversation" ? waiting() : undefined
    const node = view.Memo("strip", `${redraw.Version()}:${at}:${room}:${card}:${moves}:${motion}:${shown.key}`, () => {
      if (at === "edge") {
        const { content, bottom } = draw(shown, model, room, motion, EDGE, card, (used) => (room - used) / 2)
        return ui.box({ key: "rail", w: WIDTH, h: "full" }, [ui.box({ w: EDGE.square, pin: { left: (WIDTH - EDGE.square) / 2, bottom } }, [content])])
      }
      const { content, bottom } = draw(shown, model, insideRoom(room, card).tall, motion, INSIDE, card, (used) => lift(room, used, card))
      // Out of the flow and only as big as its squares: it moves nothing and leaves the text its clicks.
      return ui.box({ key: "hang", w: "full", h: 0 }, [ui.box({ key: "rail", w: INSIDE.square, pin: { left: INSIDE_LEFT, bottom } }, [content])])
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
          const height = typeof props?.height === "number" && Number.isFinite(props.height) ? props.height : 0
          if (height !== room) {
            room = height
            // The slot in the conversation places itself by this height: it draws again after this render.
            if (hangs) deps.delay(0, fire)
          }
          return render("edge", view, props?.sessionId)
        },
        null,
      ),
  })
  if (supportsInside(ctx.contract))
    guard(
      "rail.inside",
      () => {
        ctx.AddSlot({ id: "inside", at: "composer.before", render: (view, props) => guard("rail.render", () => render("conversation", view, props?.sessionId), null) })
        hangs = true
      },
      undefined,
    )

  return {
    place,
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
