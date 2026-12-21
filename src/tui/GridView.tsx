// The grid of squares in the terminal's sidebar: a header (`Waypoints · 230`, ★, ↩), then the
// lines of `gridRows`, cells side by side with no space between them. Thin on purpose: what it
// draws comes from src/tui/grid.ts, and every callback the terminal makes goes through `guard`.
import type { Plugin } from "@opencode/plugin/tui"

type Context = Plugin.Context
import type { BoxRenderable, MouseEvent } from "@opentui/core"
import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { guard, guardAsync } from "../guard"
import type { MessageID } from "../model/types"
import type { FeedState } from "../source/feed"
import { compactionHelp, dayHelp, type Texts } from "../view/texts"
import { MARK_HEX } from "../view/colors"
import { cellWidth, focusOf, gridLayout, gridRows, rule, type GridCell, type GridLine } from "./grid"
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
/** The size assumed until the grid's own box has been laid out: 40 columns, the screen less 4 rows. */
const WIDTH = 40
const SPARE_ROWS = 4
/**
 * Rows of the screen below the grid it may not count on: the sidebar's footer (2.6.6: a blank row,
 * the folder, a blank row) less the spare row `gridLayout` keeps. Measured at 160×45 and 160×24.
 */
const FOOTER_ROWS = 2

export function Grid(props: { sessionID: string; app: GridApp }) {
  const app = props.app
  const theme = () => app.context.theme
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
  let node: BoxRenderable | undefined
  const resized = () => measure(node)
  guard("tui.grid.size", () => app.context.renderer.on("resize", resized), undefined)
  onCleanup(() => guard("tui.grid.size", () => app.context.renderer.off("resize", resized), undefined))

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
  const size = createMemo(() => {
    const measured = box()
    const height = Number.isFinite(screen()) && screen() > 0 ? screen() : 24
    if (measured === undefined) return { width: WIDTH, rows: height - SPARE_ROWS }
    const top = Math.max(0, Math.min(height, measured.top))
    return { width: measured.width, rows: height - top - FOOTER_ROWS }
  })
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

  const cellColor = (cell: GridCell) => {
    if (cell.kind === "waypoint" && cell.color !== undefined) return MARK_HEX[cell.color].fill
    if (cell.kind === "pending" || (cell.kind === "waypoint" && cell.dim)) return theme().text.faint
    return cell.kind === "gap" ? theme().text.muted : theme().text.base
  }

  const lineText = (line: Exclude<GridLine, { kind: "cells" }>) =>
    guard(
      "tui.grid.line",
      () => {
        if (line.kind === "day") return rule(dayHelp(app.texts, { kind: "day", id: "", created: line.created }), size().width, "╌")
        const label = compactionHelp(app.texts, { kind: "compaction", id: "", created: line.created, status: line.status, reason: line.reason })
        return rule(label, size().width, "─")
      },
      "",
    )

  return (
    <Show when={guard("tui.grid", () => shown(), false)}>
      <box
        flexDirection="column"
        flexShrink={0}
        ref={(value: BoxRenderable) => {
          node = value
        }}
        onSizeChange={function (this: BoxRenderable) {
          measure(this)
        }}
      >
        <box flexDirection="row" flexShrink={0}>
          <text fg={theme().text.muted} wrapMode="none" selectable={false}>
            {header()}
          </text>
          <Show when={ready() !== undefined}>
            <text
              fg={onlyMarked() ? theme().text.feedback.warning.base : theme().text.muted}
              wrapMode="none"
              selectable={false}
              onMouseUp={click("tui.filter", (event) => {
                if (event.button === LEFT) app.state.toggleOnlyMarked()
              })}
            >
              {" ★"}
            </text>
            <text
              fg={theme().text.muted}
              wrapMode="none"
              selectable={false}
              onMouseUp={click("tui.back", (event) => {
                if (event.button === LEFT) guardAsync("tui.back", () => app.jumper.back(props.sessionID))
              })}
            >
              {" ↩"}
            </text>
          </Show>
        </box>
        <For each={lines()}>
          {(line) =>
            line.kind === "cells" ? (
              <box flexDirection="row" flexShrink={0}>
                <For each={line.cells}>
                  {(cell) => (
                    <text fg={cellColor(cell)} wrapMode="none" selectable={false} onMouseUp={onCell(cell)}>
                      {cell.label}
                    </text>
                  )}
                </For>
              </box>
            ) : (
              <text fg={theme().text.muted} wrapMode="none" truncate selectable={false}>
                {lineText(line)}
              </text>
            )
          }
        </For>
      </box>
    </Show>
  )
}
