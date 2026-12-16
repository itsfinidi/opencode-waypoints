import { batch, createEffect, createMemo, createSignal, For, Match, on, onCleanup, Show, Switch, type JSX } from "solid-js"
import type { RailBox } from "../host/timeline"
import type { Row } from "../model/days"
import { MARK_COLORS, type MarkColor, type Marks } from "../model/marks"
import type { Item, MessageID } from "../model/types"
import { clampFocus, slotsFor, windowItems, type Entry, type Gap } from "../model/window"
import { MarkMenu } from "./MarkMenu"
import { Preview } from "./Preview"
import { Square } from "./Square"

/** How long the pointer rests on a square before its preview shows, in ms. */
export const PREVIEW_DELAY = 150
/** Side of a square and the space between two, in px. The stylesheet uses the same values. */
const SQUARE = 22
const COMPACT_SQUARE = 18
const SPACE = 4
/** How far the wheel turns over the strip to move the window by one message, in px. */
const WHEEL_STEP = 40
/** What the strip and the space around a card take from the free margin, and the least a card can be, in px. */
const CARD_MARGIN = 52
const CARD_MIN = 220

export interface RailProps {
  /** What to show, already filtered: waypoints, compaction marks, pending prompts and the start of each new day. */
  items: readonly Row[]
  marks: Marks
  /** The waypoint being read. */
  active: MessageID | undefined
  /** Its number, which places it among the others when the strip is not showing it. */
  activeNumber: number | undefined
  box: RailBox
  /** No free margin beside the text: smaller squares, see-through until hovered. */
  compact: boolean
  /** The side of the conversation the strip is on: the left, or the right in a right-to-left interface. */
  side: "left" | "right"
  canGoBack: boolean
  hasMarks: boolean
  onlyMarked: boolean
  /** The waypoint a jump is looking for. */
  seeking: MessageID | undefined
  /** The start of the reply to a message, when that part of the session is loaded. */
  reply(id: MessageID): string | undefined
  t(key: string, params?: Record<string, string | number>): string
  plural(key: string, count: number): string
  time(created: number): string
  /** The date of a day line. */
  day(created: number): string
  /** The dates a gap covers. */
  span(from: number, to: number): string
  onJump(id: MessageID): void
  onCancelJump(): void
  onBack(): void
  onMark(id: MessageID, color: MarkColor | undefined): void
  onToggleOnlyMarked(): void
}

type Waypoint = Extract<Item, { kind: "waypoint" }>
const isWaypoint = (entry: Entry): entry is Waypoint => entry.kind === "waypoint"
const keyOf = (entry: Entry) => `${entry.kind}:${entry.id}`
/** The dots a gap has for the colours of the marks it hides. */
const DOTS = 3
// A stored mark may be anything. Only the names of the five colours go into markup or a style.
const isColor = (value: unknown): value is MarkColor => (MARK_COLORS as readonly unknown[]).includes(value)

/**
 * The strip of numbered squares beside the conversation. A long session is cut the way a
 * table's pagination is: the first message, the last one and those around the one being
 * read, with a gap for each hidden run.
 */
export function Rail(props: RailProps): JSX.Element {
  let nav!: HTMLElement
  const squares = new Map<MessageID, HTMLButtonElement>()
  const [previewed, setPreviewed] = createSignal<MessageID>()
  const [menu, setMenu] = createSignal<MessageID>()
  // Where a card hangs from: a square in the lower half of the strip opens it upwards, so it stays on screen.
  const [anchor, setAnchor] = createSignal({ offset: 0, up: false })
  let pointerInside = false
  // A square has focus and the keyboard put it there: the window must not move away from it.
  let keyboard = false
  // What the user touched last, anywhere in the app. Focus that follows a key is keyboard focus.
  let lastInput: "keyboard" | "pointer" = "pointer"
  // The square that has focus, to give focus a place to go if that square is taken away.
  let focused: { id: MessageID; number: number } | undefined
  let turned = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))

  const waypoints = createMemo(() => props.items.filter(isWaypoint))
  const indexOf = createMemo(() => new Map(waypoints().map((item, index) => [item.id, index])))
  const pitch = () => (props.compact ? COMPACT_SQUARE : SQUARE) + SPACE
  const pending = createMemo(() => props.items.reduce((count, item) => count + (item.kind === "pending" ? 1 : 0), 0))
  // Room is kept for the two squares that come and go above and below, so the block does not grow past the box.
  const slots = createMemo(() => slotsFor(props.box.height - (2 + pending()) * pitch(), pitch()))

  // Where the window is. It follows the message being read; it holds still while the pointer
  // is over the strip; and it goes where the user takes it with a gap, the wheel or the arrows.
  const [mode, setMode] = createSignal<"follow" | "hold" | "browse">("follow")
  const [position, setPosition] = createSignal(0)
  const reading = createMemo<number>((previous) => {
    const all = waypoints()
    const index = props.active === undefined ? undefined : indexOf().get(props.active)
    if (index !== undefined) return index
    const number = props.activeNumber
    if (number === undefined) return Math.max(0, Math.min(all.length - 1, previous))
    // With only the marked messages showing, the one being read may not be among them:
    // the window goes around the last one before it.
    let low = 0
    let high = all.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (all[middle]!.number <= number) low = middle + 1
      else high = middle
    }
    return Math.max(0, low - 1)
  }, Infinity)
  const focus = createMemo(() => clampFocus(waypoints().length, slots(), mode() === "follow" ? reading() : position()))
  const browse = (index: number) => {
    setPosition(clampFocus(waypoints().length, slots(), index))
    setMode("browse")
  }
  createEffect(
    on(
      () => props.active,
      () => {
        // A focused square that was removed says nothing: check that focus is still in the strip.
        if (keyboard && !nav.contains(document.activeElement)) keyboard = false
        if (!held()) setMode("follow")
      },
      { defer: true },
    ),
  )
  // Three things keep the window where it is: the pointer over the strip, an open mark menu
  // and keyboard focus on a square.
  const held = () => pointerInside || keyboard || menu() !== undefined
  const hold = () => {
    if (mode() !== "follow") return
    setPosition(focus())
    setMode("hold")
  }
  /** The window follows the reading again, once nothing is holding it. */
  const release = () => {
    if (!held() && mode() === "hold") setMode("follow")
  }
  const usingKeyboard = () => (lastInput = "keyboard")
  const usingPointer = () => {
    lastInput = "pointer"
    if (!keyboard) return
    keyboard = false
    release()
  }
  document.addEventListener("keydown", usingKeyboard, true)
  document.addEventListener("pointerdown", usingPointer, true)
  document.addEventListener("wheel", usingPointer, { capture: true, passive: true })
  onCleanup(() => {
    document.removeEventListener("keydown", usingKeyboard, true)
    document.removeEventListener("pointerdown", usingPointer, true)
    document.removeEventListener("wheel", usingPointer, true)
  })

  // Rows are keyed by id, so a square keeps its element, focus and menu when the list is rebuilt.
  const entries = createMemo(() => windowItems(props.items, focus(), slots(), props.marks.marks))
  const keys = createMemo(() => entries().map(keyOf))
  const byKey = createMemo(() => new Map(entries().map((entry) => [keyOf(entry), entry])))
  const drawn = createMemo(() => entries().filter(isWaypoint))
  const byID = createMemo(() => new Map(drawn().map((item) => [item.id, item])))
  const tabbable = createMemo(() => (props.active !== undefined && byID().has(props.active) ? props.active : drawn()[0]?.id))

  const summary = (item: Waypoint) => item.preview || (item.files > 0 ? props.plural("preview.attachments", item.files) : "")
  const label = (item: Waypoint) => {
    const name = props.t("square.label", { number: item.number })
    const text = summary(item)
    return text ? `${name}: ${text}` : name
  }
  // The dates of a gap say something only in a session that has more than one day.
  const severalDays = createMemo(() => props.items.some((item) => item.kind === "day"))
  /** Which messages a gap hides and what goes unseen with them. A part with nothing to say is left out. */
  const gapLabel = (gap: Gap) =>
    [
      props.t("gap.label", { from: gap.from, to: gap.to }),
      severalDays() ? props.span(gap.hides.first, gap.hides.last) : "",
      gap.hides.marked > 0 ? props.plural("gap.marked", gap.hides.marked) : "",
      gap.hides.compactions > 0 ? props.plural("gap.compactions", gap.hides.compactions) : "",
    ]
      .filter((part) => part.trim() !== "")
      .join(" · ")
  /** One colour for each dot: they fill from the first dot and the last colour repeats. */
  const dotStyle = (colors: readonly MarkColor[]) =>
    colors.length > 0 ? Object.fromEntries(Array.from({ length: DOTS }, (_, dot) => [`--wp-dot-${dot + 1}`, `var(--wp-${colors[Math.min(dot, colors.length - 1)]})`])) : undefined
  const place = (id: MessageID) => {
    const square = squares.get(id)
    if (!square) return
    const box = square.getBoundingClientRect()
    const strip = nav.getBoundingClientRect()
    const up = box.top + box.height / 2 > strip.top + strip.height / 2
    setAnchor({ offset: Math.round(up ? strip.bottom - box.bottom : box.top - strip.top), up })
  }

  const preview = (id: MessageID, show: boolean, now: boolean) => {
    clearTimeout(timer)
    if (!show) return void setPreviewed(undefined)
    const open = () => {
      if (menu() !== undefined) return
      place(id)
      setPreviewed(id)
    }
    if (now) open()
    else timer = setTimeout(open, PREVIEW_DELAY)
  }
  const openMenu = (id: MessageID) => {
    clearTimeout(timer)
    setPreviewed(undefined)
    place(id)
    // The menu hangs from its square: the window must not move while it is open.
    hold()
    setMenu(id)
  }
  const closeMenu = () => {
    const id = menu()
    // Focus goes back to the square before the menu's own elements go. Chromium blurs a focused
    // element as it removes it, and that would read as focus leaving the strip.
    batch(() => {
      setMenu(undefined)
      if (id !== undefined) squares.get(id)?.focus()
    })
    // A menu closed with Escape leaves keyboard focus on its square, also for someone who opened it
    // with the mouse: the window stays until they touch the mouse again.
    release()
  }
  const move = (from: MessageID, key: "ArrowUp" | "ArrowDown" | "Home" | "End") => {
    const all = waypoints()
    const index = indexOf().get(from) ?? 0
    const next = Math.max(0, Math.min(all.length - 1, key === "Home" ? 0 : key === "End" ? all.length - 1 : index + (key === "ArrowDown" ? 1 : -1)))
    const target = all[next]
    if (!target) return
    keyboard = true
    if (!squares.has(target.id)) browse(next)
    squares.get(target.id)?.focus()
  }
  const turn = (event: WheelEvent) => {
    const count = waypoints().length
    if (count <= slots()) return
    // The strip is not part of the conversation: turning the wheel over it never scrolls anything else.
    event.preventDefault()
    // One message at a time: a mouse sends a whole notch at once, a trackpad many small moves that add up.
    turned += event.deltaMode === 0 ? event.deltaY : event.deltaY * WHEEL_STEP
    if (Math.abs(turned) < WHEEL_STEP) return
    const step = Math.sign(turned)
    turned = 0
    browse(focus() + step)
  }

  // Keyboard focus never ends up on nothing: when its square goes away, the nearest one that shows takes it.
  createEffect(() => {
    const known = byID()
    const lost = focused
    if (!lost || known.has(lost.id)) return
    focused = undefined
    if (!keyboard || nav.contains(document.activeElement)) return
    let nearest: Waypoint | undefined
    for (const item of known.values()) if (!nearest || Math.abs(item.number - lost.number) < Math.abs(nearest.number - lost.number)) nearest = item
    const square = nearest && squares.get(nearest.id)
    if (square) return square.focus()
    keyboard = false
    release()
  })

  // A square that is no longer drawn takes its preview and menu with it.
  createEffect(() => {
    const known = byID()
    const shown = menu()
    if (shown !== undefined && !known.has(shown)) {
      setMenu(undefined)
      release()
    }
    const hovered = previewed()
    if (hovered !== undefined && !known.has(hovered)) setPreviewed(undefined)
  })

  const previewItem = createMemo(() => {
    const id = previewed()
    return id === undefined || menu() !== undefined ? undefined : byID().get(id)
  })
  const menuItem = createMemo(() => {
    const id = menu()
    return id === undefined ? undefined : byID().get(id)
  })

  return (
    <nav
      ref={nav}
      class="wp-rail"
      aria-label={props.t("rail.label")}
      data-compact={props.compact ? "" : undefined}
      data-side={props.side}
      style={{
        "--wp-top": `${props.box.top}px`,
        "--wp-height": `${props.box.height}px`,
        "--wp-right": `${props.box.right}px`,
        "--wp-left": `${props.box.left}px`,
        "--wp-card": `${Math.max(CARD_MIN, Math.round(props.side === "left" ? props.box.roomLeft : props.box.roomRight) - CARD_MARGIN)}px`,
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && props.seeking !== undefined) props.onCancelJump()
      }}
      on:focusin={(event: FocusEvent) => {
        focused = undefined
        for (const [id, element] of squares) if (element === event.target) focused = { id, number: byID().get(id)?.number ?? 0 }
        // Focus inside the mark menu belongs to the square the menu hangs from.
        const open = menu()
        const inMenu = open !== undefined && event.target instanceof Element && event.target.closest(".wp-menu") !== null
        if (!focused && inMenu) focused = { id: open, number: byID().get(open)?.number ?? 0 }
        if (focused && lastInput === "keyboard") {
          keyboard = true
          hold()
        } else if (!focused) {
          // The back and filter squares are not messages: nothing to keep in place.
          keyboard = false
          release()
        }
      }}
      on:focusout={(event: FocusEvent) => {
        if (event.relatedTarget instanceof Node && nav.contains(event.relatedTarget)) return
        // The app's window lost focus to another one: the square is still the one that has it.
        if (!event.relatedTarget && document.activeElement === event.target) return
        // A square that is being taken away may or may not say so. Either way, the effect above finds focus a place.
        if (!event.relatedTarget && focused && !byID().has(focused.id)) return
        focused = undefined
        keyboard = false
        release()
      }}
    >
      <div
        class="wp-block"
        on:pointerenter={() => {
          pointerInside = true
          hold()
        }}
        on:pointerleave={() => {
          pointerInside = false
          turned = 0
          release()
        }}
        on:wheel={turn}
      >
        <Show when={props.canGoBack}>
          <button type="button" class="wp-square wp-back" aria-label={props.t("back")} title={props.t("back")} onClick={() => props.onBack()}>
            ↩
          </button>
        </Show>
        <div class="wp-list">
          <For each={keys()}>
            {(key) => {
              const item = () => byKey().get(key)
              return (
                <Switch>
                  <Match when={(() => { const it = item(); return it?.kind === "waypoint" ? it : undefined })()}>
                    {(waypoint) => (
                      <Square
                        number={waypoint().number}
                        label={label(waypoint())}
                        seekingLabel={props.t("jump.seeking", { number: waypoint().number })}
                        active={props.active === waypoint().id}
                        seeking={props.seeking === waypoint().id}
                        tabbable={tabbable() === waypoint().id}
                        mark={props.marks.marks[waypoint().id]}
                        ref={(element) => {
                          const id = waypoint().id
                          squares.set(id, element)
                          onCleanup(() => squares.get(id) === element && squares.delete(id))
                        }}
                        onPress={() => (props.seeking === waypoint().id ? props.onCancelJump() : props.onJump(waypoint().id))}
                        onMenu={() => openMenu(waypoint().id)}
                        onMove={(direction) => move(waypoint().id, direction)}
                        onPreview={(show, now) => preview(waypoint().id, show, now)}
                      />
                    )}
                  </Match>
                  <Match when={(() => { const it = item(); return it?.kind === "compaction" ? it : undefined })()}>
                    {(compaction) => (
                      <div
                        class="wp-compaction"
                        classList={{ "wp-running": compaction().status === "running" }}
                        role="separator"
                        title={compaction().status === "running" ? props.t("compaction.running") : props.t(`compaction.${compaction().reason}`, { time: props.time(compaction().created) })}
                      />
                    )}
                  </Match>
                  <Match when={(() => { const it = item(); return it?.kind === "day" ? it : undefined })()}>
                    {(day) => {
                      const date = createMemo(() => props.day(day().created) || undefined)
                      return <div class="wp-day" role="separator" title={date()} aria-label={date()} />
                    }}
                  </Match>
                  <Match when={(() => { const it = item(); return it?.kind === "gap" ? it : undefined })()}>
                    {(gap) => {
                      const text = createMemo(() => gapLabel(gap()))
                      const colors = createMemo(() => gap().hides.colors.filter(isColor))
                      return (
                        <button
                          type="button"
                          class="wp-gap"
                          tabindex={-1}
                          data-from={gap().from}
                          data-to={gap().to}
                          data-days={gap().hides.days > 0 ? "" : undefined}
                          data-compactions={gap().hides.compactions > 0 ? "" : undefined}
                          data-marks={colors().join(" ") || undefined}
                          style={dotStyle(colors())}
                          aria-label={text()}
                          title={text()}
                          onClick={() => browse(gap().target)}
                        >
                          …
                        </button>
                      )
                    }}
                  </Match>
                  <Match when={(() => { const it = item(); return it?.kind === "pending" ? it : undefined })()}>
                    {(pending) => (
                      <span class="wp-square wp-pending" title={props.t(`square.pending.${pending().delivery}`)} aria-label={props.t(`square.pending.${pending().delivery}`)}>
                        …
                      </span>
                    )}
                  </Match>
                </Switch>
              )
            }}
          </For>
        </div>
        <Show when={props.hasMarks}>
          <button
            type="button"
            class="wp-square wp-filter"
            aria-pressed={props.onlyMarked ? "true" : "false"}
            aria-label={props.t(props.onlyMarked ? "filter.off" : "filter.on")}
            title={props.t(props.onlyMarked ? "filter.off" : "filter.on")}
            onClick={() => props.onToggleOnlyMarked()}
          >
            ★
          </button>
        </Show>
      </div>
      <Show when={previewItem()}>
        {(item) => (
          <Preview
            head={`#${item().number} · ${props.time(item().created)}`}
            text={summary(item())}
            reply={props.reply(item().id)}
            replyLabel={props.t("preview.reply")}
            anchor={anchor().offset}
            up={anchor().up}
          />
        )}
      </Show>
      <Show when={menuItem()}>
        {(item) => (
          <MarkMenu
            label={props.t("mark.menu", { number: item().number })}
            current={props.marks.marks[item().id]}
            colorLabel={(color) => props.t(`mark.${color}`)}
            removeLabel={props.t("mark.remove")}
            anchor={anchor().offset}
            up={anchor().up}
            onPick={(color) => {
              props.onMark(item().id, color)
              closeMenu()
            }}
            onClose={closeMenu}
          />
        )}
      </Show>
    </nav>
  )
}
