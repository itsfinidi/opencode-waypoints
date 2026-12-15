import { createEffect, createMemo, createSignal, For, Match, on, onCleanup, Show, Switch, type JSX } from "solid-js"
import type { RailBox } from "../host/timeline"
import type { MarkColor, Marks } from "../model/marks"
import type { Item, MessageID } from "../model/types"
import { MarkMenu } from "./MarkMenu"
import { Preview } from "./Preview"
import { Square } from "./Square"

/** How long the pointer rests on a square before its preview shows, in ms. */
export const PREVIEW_DELAY = 150

export interface RailProps {
  /** What to show, already filtered: waypoints, compaction marks and pending prompts. */
  items: readonly Item[]
  marks: Marks
  /** The waypoint being read. */
  active: MessageID | undefined
  box: RailBox
  /** No free margin beside the text: smaller squares, see-through until hovered. */
  compact: boolean
  /** Right-to-left interface: the strip goes on the left. */
  rtl: boolean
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
const keyOf = (item: Item) => `${item.kind}:${item.id}`

/** The strip of numbered squares beside the conversation. */
export function Rail(props: RailProps): JSX.Element {
  let nav!: HTMLElement
  let list!: HTMLDivElement
  const squares = new Map<MessageID, HTMLButtonElement>()
  const [previewed, setPreviewed] = createSignal<MessageID>()
  const [menu, setMenu] = createSignal<MessageID>()
  // Where a card hangs from: a square in the lower half of the strip opens it upwards, so it stays on screen.
  const [anchor, setAnchor] = createSignal({ offset: 0, up: false })
  let pointerInside = false
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))

  // Rows are keyed by id, so a square keeps its element, focus and menu when the list is rebuilt.
  const keys = createMemo(() => props.items.map(keyOf))
  const byKey = createMemo(() => new Map(props.items.map((item) => [keyOf(item), item])))
  const waypoints = createMemo(() => props.items.filter((item): item is Waypoint => item.kind === "waypoint"))
  const byID = createMemo(() => new Map(waypoints().map((item) => [item.id, item])))
  const tabbable = createMemo(() => (props.active !== undefined && byID().has(props.active) ? props.active : waypoints()[0]?.id))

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
    setMenu(id)
  }
  const closeMenu = () => {
    const id = menu()
    setMenu(undefined)
    if (id !== undefined) squares.get(id)?.focus()
  }
  const move = (from: MessageID, key: "ArrowUp" | "ArrowDown" | "Home" | "End") => {
    const all = waypoints()
    const index = all.findIndex((item) => item.id === from)
    const next = key === "Home" ? 0 : key === "End" ? all.length - 1 : index + (key === "ArrowDown" ? 1 : -1)
    const target = all[Math.max(0, Math.min(all.length - 1, next))]
    if (target) squares.get(target.id)?.focus()
  }

  // Keep the square of the message being read in the middle of the strip, unless the user is using the strip.
  createEffect(
    on(
      () => [props.active, keys()] as const,
      ([active]) => {
        const square = active === undefined ? undefined : squares.get(active)
        if (!square || pointerInside) return
        list.scrollTop = square.offsetTop - list.offsetTop - (list.clientHeight - square.offsetHeight) / 2
      },
    ),
  )
  // A waypoint that is gone takes its preview and menu with it.
  createEffect(() => {
    const known = byID()
    const shown = menu()
    if (shown !== undefined && !known.has(shown)) setMenu(undefined)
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
      data-side={props.rtl ? "left" : undefined}
      style={{
        "--wp-top": `${props.box.top}px`,
        "--wp-height": `${props.box.height}px`,
        "--wp-right": `${props.box.right}px`,
        "--wp-left": `${props.box.left}px`,
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && props.seeking !== undefined) props.onCancelJump()
      }}
      on:pointerenter={() => (pointerInside = true)}
      on:pointerleave={() => (pointerInside = false)}
    >
      <Show when={props.canGoBack}>
        <button type="button" class="wp-square wp-back" aria-label={props.t("back")} title={props.t("back")} onClick={() => props.onBack()}>
          ↩
        </button>
      </Show>
      <div ref={list} class="wp-list">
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
