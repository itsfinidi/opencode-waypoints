// The grid in the terminal's sidebar: a header (`Waypoints · 230`, ★ and ↩ at its end), then the
// lines of `gridRows`: the names of the days and the rows of numbers. A marked number is filled with
// its colour, a compaction is a `│` between two of them, and `‹` and `›` go to the messages that do not
// fit; what these say shows over the grid while the mouse is on them. Thin on purpose: what it draws comes from src/tui/grid.ts, and every callback the
// terminal makes goes through `guard`.
import type { Plugin } from "@opencode/plugin/tui"

type Context = Plugin.Context
import type { BoxRenderable, MouseEvent } from "@opentui/core"
import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { guard, guardAsync } from "../guard"
import type { MessageID } from "../model/types"
import type { FeedState } from "../source/feed"
import { compactionHelp, dayHelp, gapHelp, type Texts } from "../view/texts"
import { MARK_HEX } from "../view/colors"
import { cellWidth, cut, focusOf, gridLayout, themeColor, gridRows, gridSize, itemAt, placeTip, watchBox, type Compacted, type GridCell, type GridLine } from "./grid"
import type { Jumper } from "./jump"
import type { TuiState } from "./state"

/** What the grid needs of the plugin. */
export interface GridApp {
  context: Context
  texts: Texts
  state: TuiState
  /** The feed's state, as a Solid accessor. */
  feed: () => FeedState
  openFeed(sessionID: string): void
  jumper: Jumper
  openMark(sessionID: string, id: MessageID): void
  /** Tells diagnostics the size the grid is laid out in. */
  measured(size: { width: number; rows: number }): void
}

/**
 * OpenTUI's mouse buttons (`MouseButton`): the grid reads only these two. It acts on the button's
 * release, as the terminal's own buttons do: a dialog opened on the press would close on the release.
 */
const LEFT = 0
const RIGHT = 2
/** OpenTUI's `TextAttributes`: the grid uses only these two. */
const PLAIN = 0
const BOLD = 1

export function Grid(props: { sessionID: string; app: GridApp }) {
  const app = props.app
  const theme = () => app.context.theme
  // Every colour read goes through `guard`: a theme that can't give one draws a fixed grey instead.
  const muted = () => themeColor(theme, (t) => t.text.muted, "muted")
  const [box, setBox] = createSignal<{ width: number; top: number } | undefined>(undefined, { equals: (a, b) => a?.width === b?.width && a?.top === b?.top })
  const [screen, setScreen] = createSignal(guard("tui.grid.size", () => app.context.renderer.height, 0))

  /** The width of the grid's own box, and where it starts on screen: what is left below it is its height. */
  const measure = (node: BoxRenderable | undefined) =>
    guard(
      "tui.grid.size",
      () => {
        if (node === undefined) return
        const width = Math.trunc(node.width)
        const top = Math.trunc(node.y)
        if (Number.isFinite(width) && width > 0 && Number.isFinite(top)) setBox({ width, top })
        setScreen(app.context.renderer.height)
      },
      undefined,
    )
  /**
   * The grid's own box, measured after every paint (see `watchBox`): `onSizeChange` misses a box that
   * only moves when a section above it in the sidebar grows or shrinks. Hiding the grid destroys its
   * box; showing it again attaches the new one, which `current()` then gives to a resize.
   */
  const watch = watchBox<BoxRenderable>((box) => measure(box), (fn) => setTimeout(fn))
  const resized = () => measure(watch.current())
  guard("tui.grid.size", () => app.context.renderer.on("resize", resized), undefined)
  onCleanup(() => guard("tui.grid.size", () => app.context.renderer.off("resize", resized), undefined))
  const attach = (value: BoxRenderable) =>
    guard(
      "tui.grid.size",
      () => {
        const detach = watch.attach(value)
        onCleanup(detach)
      },
      undefined,
    )

  createEffect(() => {
    const sessionID = props.sessionID
    guard("tui.grid.feed", () => app.openFeed(sessionID), undefined)
  })

  const session = () => guard("tui.grid.session", () => app.context.data.session.get(props.sessionID), undefined)
  const shown = () => app.state.showGrid() && session()?.parentID === undefined
  const ready = () => {
    const state = app.feed()
    return state.status === "ready" && state.sessionID === props.sessionID ? state : undefined
  }
  const marks = () => app.state.marks(props.sessionID)
  const onlyMarked = () => app.state.onlyMarked()

  /** Columns and rows the grid has: measured once laid out, assumed before. */
  const size = createMemo(() => guard("tui.grid.size", () => gridSize(screen(), box()), gridSize(Number.NaN, undefined)))
  createEffect(() => {
    const current = size()
    guard("tui.grid.size", () => app.measured(current), undefined)
  })

  /** The lines to draw; none before the complete list, or when not even one cell fits the slot. */
  const lines = createMemo((): readonly GridLine[] => {
    const state = ready()
    if (state === undefined) return []
    const model = state.model
    const { width, rows } = size()
    return guard(
      "tui.grid",
      () => {
        if (width < cellWidth(model.count)) return []
        // Laid out for every message (`model.count`), so the cells keep their width under ★.
        const layout = gridLayout(width, rows, model.count)
        const book = marks()
        const only = onlyMarked()
        const focus = focusOf(model, book, only, app.state.focus(props.sessionID))
        return gridRows(model, book, only, focus, layout, (id) => model.waypoints.get(id)?.preview === "")
      },
      [],
    )
  })

  const header = () => {
    const state = ready()
    return state === undefined ? app.texts.t("tui.loading") : app.texts.t("tui.count", { count: state.model.count })
  }

  const click = (name: string, fn: (event: MouseEvent) => void) => (event: MouseEvent) => guard(name, () => fn(event), undefined)

  const onCell = (cell: GridCell) =>
    click("tui.click", (event) => {
      if (cell.kind === "pending") return
      if (cell.kind === "gap") {
        if (event.button === LEFT) app.state.setFocus(props.sessionID, cell.target)
        return
      }
      if (event.button === LEFT) guardAsync("tui.click", () => app.jumper.jump(props.sessionID, cell.id, cell.number))
      else if (event.button === RIGHT) app.openMark(props.sessionID, cell.id)
    })

  /** What the mouse is on: a cell, or a compaction, by its id (a gap by its side). */
  const [over, setOver] = createSignal<string | undefined>(undefined)
  const enter = (id: string) => () => guard("tui.hover", () => setOver(id), undefined)
  const leave = (id: string) => () => guard("tui.hover", () => setOver((now) => (now === id ? undefined : now)), undefined)

  const base = () => themeColor(theme, (t) => t.text.base, "base")
  const faint = () => themeColor(theme, (t) => t.text.faint, "faint")
  const raised = () => guard("tui.grid.color", () => theme().background.raised.max, undefined)
  const markOf = (cell: GridCell) => (cell.kind === "waypoint" && cell.color !== undefined ? MARK_HEX[cell.color] : undefined)
  /** A cell that does something when it is clicked, under the mouse. */
  const lit = (cell: GridCell) => cell.kind !== "pending" && over() === cell.id
  const ink = (cell: GridCell) => {
    const mark = markOf(cell)
    if (mark !== undefined) return mark.text
    if (lit(cell)) return base()
    return cell.kind === "pending" || (cell.kind === "waypoint" && cell.dim) ? faint() : base()
  }
  /**
   * The columns of a cell its colour leaves out: a short number stays in the middle of its colour.
   * They are padding, never an empty `<text>`: that one takes a column and shrinks the rest of the row.
   */
  const lead = (label: string) => Math.max(0, label.search(/\S/) - 1)
  /** Behind a cell: its mark's colour, or the theme's own for what the mouse is on; nothing without one. */
  const paper = (cell: GridCell) => markOf(cell)?.fill ?? (lit(cell) ? raised() : undefined)

  const dayText = (created: number) => guard("tui.grid.line", () => cut(dayHelp(app.texts, { kind: "day", id: "", created }), size().width), "")
  /** The text of what the mouse is on, when it has one: a compaction, or the messages an arrow shows. */
  const tip = createMemo(() =>
    guard(
      "tui.grid.line",
      () => {
        const found = itemAt(lines(), over())
        if (found === undefined) return undefined
        const { item } = found
        const text = "kind" in item ? gapHelp(app.texts, item, false) : compactionHelp(app.texts, { kind: "compaction", ...item })
        return placeTip(text, found, lines().length, size().width)
      },
      undefined,
    ),
  )
  /** The header's name and what follows it: the name stands out as those of the sidebar's own sections. */
  const title = () => {
    const text = header()
    const end = text.indexOf(" ")
    return end < 0 ? [text, ""] : [text.slice(0, end), text.slice(end)]
  }
  const starred = () => onlyMarked() || Object.keys(marks().marks).length > 0

  return (
    <Show when={guard("tui.grid", () => shown(), false)}>
      <box
        flexDirection="column"
        flexShrink={0}
        ref={attach}
        onSizeChange={function (this: BoxRenderable) {
          measure(this)
        }}
      >
        <box flexDirection="row" flexShrink={0}>
          <text fg={base()} attributes={BOLD} wrapMode="none" selectable={false}>
            {title()[0]}
          </text>
          <text fg={muted()} wrapMode="none" selectable={false}>
            {title()[1]}
          </text>
          <box flexGrow={1} />
          <Show when={ready() !== undefined}>
            <Show when={starred()}>
              <text
                fg={onlyMarked() ? themeColor(theme, (t) => t.text.feedback.warning.base, "warning") : over() === "star" ? base() : muted()}
                wrapMode="none"
                selectable={false}
                onMouseOver={enter("star")}
                onMouseOut={leave("star")}
                onMouseUp={click("tui.filter", (event) => {
                  if (event.button === LEFT) app.state.toggleOnlyMarked()
                })}
              >
                {" ★"}
              </text>
            </Show>
            <text
              fg={over() === "back" ? base() : muted()}
              wrapMode="none"
              selectable={false}
              onMouseOver={enter("back")}
              onMouseOut={leave("back")}
              onMouseUp={click("tui.back", (event) => {
                if (event.button === LEFT) guardAsync("tui.back", () => app.jumper.back(props.sessionID))
              })}
            >
              {"  ↩"}
            </text>
          </Show>
        </box>
        <For each={lines()}>
          {(line) =>
            line.kind === "cells" ? (
              <box flexDirection="row" flexShrink={0}>
                <For each={line.cells}>
                  {(cell) => (
                    <>
                      <box
                        flexDirection="row"
                        flexShrink={0}
                        paddingLeft={lead(cell.label)}
                        onMouseOver={enter(cell.id)}
                        onMouseOut={leave(cell.id)}
                        onMouseUp={onCell(cell)}
                      >
                        <text flexShrink={0} fg={ink(cell)} bg={paper(cell)} attributes={markOf(cell) !== undefined || cell.kind === "gap" ? BOLD : PLAIN} wrapMode="none" selectable={false}>
                          {cell.label.slice(lead(cell.label))}
                        </text>
                      </box>
                      <Show when={cell.after} fallback={<text flexShrink={0} selectable={false}>{" "}</text>}>
                        {(after: () => Compacted) => (
                          <text
                            flexShrink={0}
                            fg={over() === after().id ? base() : after().status === "running" ? faint() : muted()}
                            wrapMode="none"
                            selectable={false}
                            onMouseOver={enter(after().id)}
                            onMouseOut={leave(after().id)}
                          >
                            {"│"}
                          </text>
                        )}
                      </Show>
                    </>
                  )}
                </For>
              </box>
            ) : (
              <text fg={muted()} wrapMode="none" truncate selectable={false}>
                {dayText(line.created)}
              </text>
            )
          }
        </For>
        <Show when={tip()}>
          {(tip: () => ReturnType<typeof placeTip>) => (
            <box position="absolute" top={tip().top} left={tip().left} zIndex={1}>
              <text fg={base()} bg={raised()} wrapMode="none" selectable={false}>
                {tip().text}
              </text>
            </box>
          )}
        </Show>
      </box>
    </Show>
  )
}
