import { createEffect, createMemo, createSignal, For, Match, on, onCleanup, Show, Switch, type JSX } from "solid-js"
import type { RailBox } from "../host/timeline"
import type { MarkColor, Marks } from "../model/marks"
import type { Item, MessageID } from "../model/types"
import { clampFocus, slotsFor, windowItems, type Entry } from "../model/window"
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
  /** What to show, already filtered: waypoints, compaction marks and pending prompts. */
  items: readonly Item[]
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
  onJump(id: MessageID): void
  onCancelJump(): void
  onBack(): void
  onMark(id: MessageID, color: MarkColor | undefined): void
  onToggleOnlyMarked(): void
}

type Waypoint = Extract<Item, { kind: "waypoint" }>
const isWaypoint = (entry: Entry): entry is Waypoint => entry.kind === "waypoint"
const keyOf = (entry: Entry) => `${entry.kind}:${entry.id}`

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
  // The arrows are walking the strip: the window must not move away from the focused square.
  let walking = false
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
        // A focused square that left the window was removed without a word: the arrows are no longer in use.
        if (walking && !nav.contains(document.activeElement)) walking = false
        if (!pointerInside && !walking && menu() === undefined) setMode("follow")
      },
      { defer: true },
    ),
  )
  /** The window follows the reading again, once nothing is holding it. */
  const release = () => {
    if (!pointerInside && mode() === "hold") setMode("follow")
  }

  // Rows are keyed by id, so a square keeps its element, focus and menu when the list is rebuilt.
  const entries = createMemo(() => windowItems(props.items, focus(), slots()))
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
    if (mode() === "follow") {
      setPosition(focus())
      setMode("hold")
    }
    setMenu(id)
  }
  const closeMenu = () => {
    const id = menu()
    setMenu(undefined)
    if (id !== undefined) squares.get(id)?.focus()
    release()
  }
  const move = (from: MessageID, key: "ArrowUp" | "ArrowDown" | "Home" | "End") => {
    const all = waypoints()
    const index = indexOf().get(from) ?? 0
    const next = Math.max(0, Math.min(all.length - 1, key === "Home" ? 0 : key === "End" ? all.length - 1 : index + (key === "ArrowDown" ? 1 : -1)))
    const target = all[next]
    if (!target) return
    walking = true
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
      on:focusout={(event: FocusEvent) => {
        if (!(event.relatedTarget instanceof Node) || !nav.contains(event.relatedTarget)) walking = false
      }}
    >
      <div
        class="wp-block"
        on:pointerenter={() => {
          pointerInside = true
          walking = false
          if (mode() !== "follow") return
          setPosition(focus())
          setMode("hold")
        }}
        on:pointerleave={() => {
          pointerInside = false
          turned = 0
          if (mode() === "hold" && menu() === undefined) setMode("follow")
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
                  <Match when={(() => { const it = item(); return it?.kind === "gap" ? it : undefined })()}>
                    {(gap) => (
                      <button
                        type="button"
                        class="wp-gap"
                        tabindex={-1}
                        data-from={gap().from}
                        data-to={gap().to}
                        aria-label={props.t("gap.label", { from: gap().from, to: gap().to })}
                        title={props.t("gap.label", { from: gap().from, to: gap().to })}
                        onClick={() => browse(gap().target)}
                      >
                        …
                      </button>
                    )}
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
