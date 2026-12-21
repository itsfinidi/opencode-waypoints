import { describe, expect, test } from "vitest"
import { problems } from "../src/guard"
import { buildModel } from "../src/model/build"
import type { Marks } from "../src/model/marks"
import type { CompactionInput, Model, PendingInput, UserInput } from "../src/model/types"
import { MIN_SLOTS } from "../src/model/window"
import { cellWidth, focusOf, FALLBACK_COLOR, gridLayout, gridRows, gridSize, rule, themeColor, watchBox, type GridCell, type GridLine } from "../src/tui/grid"

const id = (n: number) => `msg_${String(n).padStart(4, "0")}`
/** Noon of a local day of December 2026: a day line falls where `day` changes. */
const at = (day: number, minute: number) => new Date(2026, 11, day, 12, minute).getTime()

/** `count` messages; message n is on `dayOf(n)` (all on the 20th unless said). */
function users(count: number, dayOf: (n: number) => number = () => 20, over: Record<number, Partial<UserInput>> = {}): UserInput[] {
  return Array.from({ length: count }, (_, index) => ({ id: id(index + 1), created: at(dayOf(index + 1), index), text: `message ${index + 1}`, files: 0, ...over[index + 1] }))
}

function model(list: readonly UserInput[], compactions: readonly CompactionInput[] = [], pending: readonly PendingInput[] = []): Model {
  return buildModel({ users: list, compactions, pending, child: false })
}

const NO_MARKS: Marks = { version: 1, marks: {} }
const never = () => false

/** One text per line: the labels of a row joined, or a line's kind. */
const show = (lines: readonly GridLine[]) => lines.map((line) => (line.kind === "cells" ? line.cells.map((cell) => cell.label).join("") : `-${line.kind}-`))
const cells = (lines: readonly GridLine[]) => lines.flatMap((line) => (line.kind === "cells" ? line.cells : []))
const waypoint = (cell: GridCell | undefined) => (cell?.kind === "waypoint" ? cell : undefined)

describe("cellWidth", () => {
  test("two digits at least, the brackets around them", () => {
    expect(cellWidth(5)).toBe(4)
    expect(cellWidth(99)).toBe(4)
    expect(cellWidth(230)).toBe(5)
    expect(cellWidth(1000)).toBe(6)
  })
})

describe("gridLayout", () => {
  test("160×45 sidebar fits 230 squares at 7 per row", () => {
    // Measured in notas.local/evidencia/2026-12-21-spike-tui/02-long-grid-full.txt (160×45): the sidebar's
    // content starts at column 120, and seven 5-column cells `[  1]` wrapped before an eighth, so the slot is
    // narrower than 40; 38 is the 42-column sidebar less its padding (36b-narrow-sidebar-toggled.txt agrees:
    // content from column 60 of 100). The slot runs from the header (row 8) to row 42, above the sidebar's footer.
    const layout = gridLayout(38, 35, 230)
    expect(layout.perRow).toBe(7)
    expect(layout.slots).toBe(231)
    expect(layout.slots).toBeGreaterThanOrEqual(230)
  })

  test("4-digit numbers widen every cell", () => {
    expect(gridLayout(38, 35, 999).perRow).toBe(7)
    const layout = gridLayout(38, 35, 1000)
    expect(layout.perRow).toBe(6)
    expect(layout.slots).toBe(6 * 33)
    // Every label is as wide as the widest number, so no cell is cut.
    const lines = gridRows(model(users(1000)), NO_MARKS, false, 999, layout, never)
    for (const cell of cells(lines)) expect(cell.label).toHaveLength(6)
    for (const line of lines) if (line.kind === "cells") expect(line.cells.length * 6).toBeLessThanOrEqual(38)
    expect(show(lines).at(-1)).toMatch(/\[1000\]$/)
    expect(cells(lines)[0]!.label).toBe("[   1]")
  })

  test("tiny sidebar still gives MIN_SLOTS", () => {
    expect(gridLayout(3, 2, 230)).toEqual({ perRow: 1, slots: MIN_SLOTS })
    expect(gridLayout(0, 0, 230)).toEqual({ perRow: 1, slots: MIN_SLOTS })
    expect(gridLayout(Number.NaN, Number.NaN, 230)).toEqual({ perRow: 1, slots: MIN_SLOTS })
    expect(gridLayout(-5, -5, 230)).toEqual({ perRow: 1, slots: MIN_SLOTS })
  })
})

describe("gridRows", () => {
  const roomy = { perRow: 7, slots: 100 }

  test("fills rows of perRow", () => {
    expect(show(gridRows(model(users(9)), NO_MARKS, false, 0, { perRow: 4, slots: 100 }, never))).toEqual(["[ 1][ 2][ 3][ 4]", "[ 5][ 6][ 7][ 8]", "[ 9]"])
  })

  test("a day line breaks the row", () => {
    const m = model(users(6, (n) => (n <= 2 ? 20 : 21)))
    const lines = gridRows(m, NO_MARKS, false, 0, { perRow: 4, slots: 100 }, never)
    expect(show(lines)).toEqual(["[ 1][ 2]", "-day-", "[ 3][ 4][ 5][ 6]"])
    expect(lines[1]).toEqual({ kind: "day", created: at(21, 2) })
  })

  test("a compaction line breaks the row", () => {
    const list = users(5)
    const m = model(list, [{ id: "msg_c", created: list[3]!.created - 1, status: "completed", reason: "auto" }])
    const lines = gridRows(m, NO_MARKS, false, 0, { perRow: 7, slots: 100 }, never)
    expect(show(lines)).toEqual(["[ 1][ 2][ 3]", "-compaction-", "[ 4][ 5]"])
    expect(lines[1]).toEqual({ kind: "compaction", status: "completed", reason: "auto", created: list[3]!.created - 1 })
  })

  test("a line at a row's end leaves no empty row", () => {
    const m = model(users(8, (n) => (n <= 4 ? 20 : 21)))
    expect(show(gridRows(m, NO_MARKS, false, 0, { perRow: 4, slots: 100 }, never))).toEqual(["[ 1][ 2][ 3][ 4]", "-day-", "[ 5][ 6][ 7][ 8]"])
  })

  test("pending squares have no number", () => {
    const m = model(users(3), [], [{ id: "msg_p", delivery: "queue", text: "later" }])
    const lines = gridRows(m, NO_MARKS, false, 0, roomy, never)
    expect(show(lines)).toEqual(["[ 1][ 2][ 3][ ·]"])
    const pending = cells(lines).at(-1)!
    expect(pending).toEqual({ kind: "pending", id: "msg_p", label: "[ ·]" })
    expect("number" in pending).toBe(false)
    // Three-digit cells: the dot keeps the width.
    const wide = gridRows(model(users(150), [], [{ id: "msg_p", delivery: "steer", text: "now" }]), NO_MARKS, false, 149, { perRow: 7, slots: 9 }, never)
    expect(cells(wide).at(-1)).toEqual({ kind: "pending", id: "msg_p", label: "[ · ]" })
  })

  test("gap cell keeps the cell width", () => {
    const lines = gridRows(model(users(230)), NO_MARKS, false, 229, { perRow: 7, slots: 14 }, never)
    expect(show(lines)).toEqual(["[  1][ … ][219][220][221][222][223]", "[224][225][226][227][228][229][230]"])
    const gap = cells(lines)[1]!
    expect(gap).toEqual({ kind: "gap", from: 2, to: 218, target: expect.any(Number), label: "[ … ]" })
    for (const cell of cells(lines)) expect(cell.label).toHaveLength(cellWidth(230))
    // Two-digit and four-digit cells.
    expect(cells(gridRows(model(users(50)), NO_MARKS, false, 0, { perRow: 7, slots: 9 }, never)).find((cell) => cell.kind === "gap")!.label).toBe("[ …]")
    expect(cells(gridRows(model(users(1200)), NO_MARKS, false, 0, { perRow: 7, slots: 9 }, never)).find((cell) => cell.kind === "gap")!.label).toBe("[  … ]")
  })

  test("gap target moves the window", () => {
    const m = model(users(230))
    const layout = { perRow: 7, slots: 14 }
    const gap = cells(gridRows(m, NO_MARKS, false, 229, layout, never)).find((cell) => cell.kind === "gap")
    expect(gap?.kind).toBe("gap")
    if (gap?.kind !== "gap") return
    const moved = show(gridRows(m, NO_MARKS, false, gap.target, layout, never))
    expect(moved.join("")).toContain("[213]")
    expect(moved.join("")).not.toContain("[219]")
  })

  test("only marked keeps their numbers", () => {
    const m = model(users(120))
    const marks: Marks = { version: 1, marks: { [id(7)]: "red", [id(42)]: "blue", [id(118)]: "green" } }
    const lines = gridRows(m, marks, true, 0, roomy, never)
    expect(show(lines)).toEqual(["[  7][ 42][118]"])
    expect(cells(lines).map((cell) => waypoint(cell)?.color)).toEqual(["red", "blue", "green"])
    expect(cells(lines).map((cell) => waypoint(cell)?.number)).toEqual([7, 42, 118])
  })

  test("marked squares carry their colour, others none", () => {
    const lines = gridRows(model(users(3)), { version: 1, marks: { [id(2)]: "purple" } }, false, 0, roomy, never)
    expect(cells(lines).map((cell) => waypoint(cell)?.color)).toEqual([undefined, "purple", undefined])
  })

  test("attachment-only waypoint is dim", () => {
    const m = model(users(4, undefined, { 2: { text: "", files: 1 } }))
    const empty = (key: string) => m.waypoints.get(key)?.preview === ""
    const lines = gridRows(m, NO_MARKS, false, 0, roomy, empty)
    expect(cells(lines).map((cell) => waypoint(cell)?.dim)).toEqual([false, true, false, false])
    expect(waypoint(cells(lines)[1])).toEqual({ kind: "waypoint", id: id(2), number: 2, label: "[ 2]", dim: true })
  })

  test("an empty session has no lines", () => {
    expect(gridRows(model([]), NO_MARKS, false, 0, roomy, never)).toEqual([])
  })
})

describe("focusOf", () => {
  const m = model(users(10))
  const marks: Marks = { version: 1, marks: { [id(2)]: "red", [id(6)]: "blue" } }
  test("the last visible message until the user moves the window", () => {
    expect(focusOf(m, NO_MARKS, false, undefined)).toBe(9)
    expect(focusOf(m, marks, true, undefined)).toBe(1)
    expect(focusOf(model([]), NO_MARKS, false, undefined)).toBe(0)
  })
  test("a set focus stays inside the visible messages", () => {
    expect(focusOf(m, NO_MARKS, false, 3)).toBe(3)
    expect(focusOf(m, NO_MARKS, false, 40)).toBe(9)
    expect(focusOf(m, marks, true, 5)).toBe(1)
    expect(focusOf(m, NO_MARKS, false, -2)).toBe(0)
    expect(focusOf(m, NO_MARKS, false, Number.NaN)).toBe(9)
  })
})

describe("rule", () => {
  test("a label between runs of the fill, as wide as the slot", () => {
    expect(rule("Today", 20, "╌")).toBe("╌╌ Today ╌╌╌╌╌╌╌╌╌╌╌")
    expect(rule("Today", 20, "╌")).toHaveLength(20)
    expect(rule("", 6, "─")).toBe("──────")
  })
  test("a label wider than the slot is cut, never wrapped", () => {
    expect(rule("Context compacted automatically", 12, "─")).toBe("── Context …")
    // Seen in the terminal at 160×45 (a 37-column slot): the cut label lost its "…" and read "6:35".
    // Then it read "· 6:3 …", a time cut through: a cut ends at the last whole word that fits.
    expect(rule("Context compacted manually · 6:35 PM", 37, "─")).toBe("── Context compacted manually …──────")
    expect(rule("Context compacted manually · 8:41 PM", 36, "─")).toBe("── Context compacted manually …─────")
    expect(rule("Context compacted manually · 8:41 PM", 38, "─")).toBe("── Context compacted manually · 8:41 …")
    expect(rule("Today · 8:41 PM", 13, "╌")).toBe("╌╌ Today …╌╌╌")
    // A first word too long for the slot is cut between characters.
    expect(rule("abcdefghij", 8, "─")).toBe("── abc …")
    expect(rule("Compaction done", 10, "─")).toBe("── Compa …")
    expect(rule("Today", 0, "╌")).toBe("")
    expect(rule("Today", Number.NaN, "╌")).toBe("")
  })
  test("a Chinese, Japanese or Korean label is measured in the terminal's columns: two for each of its characters", () => {
    // Seen in the terminal (2.6.6) at 160×45, a 37-column slot: counted as one column each, "今日"
    // and "コンテキストを手動で圧縮 · 7:33" ran past the slot and the terminal cut them in the middle with "...".
    expect(rule("今日", 37, "╌")).toBe(`╌╌ 今日 ${"╌".repeat(29)}`)
    expect(rule("コンテキストを手動で圧縮 · 7:33", 37, "─")).toBe("── コンテキストを手動で圧縮 · 7:33 ──")
    expect(rule("컨텍스트 수동 압축됨 · 오후 7:34", 37, "─")).toBe("── 컨텍스트 수동 압축됨 · 오후 7:34 ─")
    // With no space in what fits, cut between characters, never through one; the fill makes up the
    // column a wide one would not fit.
    expect(rule("コンテキストを手動で圧縮 · 7:33", 20, "─")).toBe("── コンテキストを …─")
    // With one, at the last space, as in English.
    expect(rule("コンテキストを手動で圧縮 · 7:33", 33, "─")).toBe("── コンテキストを手動で圧縮 …────")
    expect(rule("컨텍스트 수동 압축됨 · 오후 7:34", 21, "─")).toBe("── 컨텍스트 수동 …───")
    expect(rule("上下文已手动压缩", 6, "─")).toBe("── …──")
  })
})

describe("gridSize", () => {
  test("measured: the rows from the grid's top down to the sidebar's footer", () => {
    // Seen in the terminal (2.6.6): at 160×45 the grid starts on row 8 (0-based) and 35 rows fill it
    // exactly with gridLayout's spare row; at 160×24, 14.
    expect(gridSize(45, { width: 37, top: 8 })).toEqual({ width: 37, rows: 35 })
    expect(gridSize(24, { width: 37, top: 8 })).toEqual({ width: 37, rows: 14 })
    expect(gridLayout(38, gridSize(45, { width: 38, top: 8 }).rows, 230).slots).toBeGreaterThanOrEqual(230)
  })

  test("content growing above the grid takes its rows", () => {
    expect(gridSize(45, { width: 37, top: 13 })).toEqual({ width: 37, rows: 30 })
    expect(gridSize(45, { width: 37, top: 3 })).toEqual({ width: 37, rows: 40 })
  })

  test("not measured yet: 40 columns and the screen less 4 rows", () => {
    expect(gridSize(45, undefined)).toEqual({ width: 40, rows: 41 })
  })

  test("a screen height that is not a number is 24 rows", () => {
    for (const screen of [Number.NaN, 0, -3, Number.POSITIVE_INFINITY]) {
      expect(gridSize(screen, undefined), String(screen)).toEqual({ width: 40, rows: 20 })
      expect(gridSize(screen, { width: 37, top: 8 }), String(screen)).toEqual({ width: 37, rows: 14 })
    }
  })

  test("a top off the screen is clamped, and rows never go below 0", () => {
    // Scrolled up past the top: as if at the top.
    expect(gridSize(45, { width: 37, top: -6 })).toEqual({ width: 37, rows: 43 })
    expect(gridSize(24, { width: 37, top: 30 })).toEqual({ width: 37, rows: 0 })
    expect(gridSize(24, { width: 37, top: 23 })).toEqual({ width: 37, rows: 0 })
    expect(gridSize(24, { width: 37, top: Number.NaN })).toEqual({ width: 37, rows: 22 })
    expect(gridSize(45.7, { width: 37.9, top: 8.4 })).toEqual({ width: 37, rows: 35 })
  })
})

describe("watchBox", () => {
  type Box = { name: string; onLifecyclePass: (() => void) | null }
  const box = (name: string): Box => ({ name, onLifecyclePass: null })
  /** A watch whose "after the paint" timers run when `flush` says, recording what it measured. */
  function setup(measure: (box: Box) => void = () => {}) {
    const measured: string[] = []
    const timers: (() => void)[] = []
    const watch = watchBox<Box>((value) => (measured.push(value.name), measure(value)), (fn) => void timers.push(fn))
    const flush = () => {
      for (const fn of timers.splice(0)) fn()
    }
    return { watch, measured, timers, flush }
  }

  test("every paint asks for one measurement after it, however many passes ran", () => {
    const { watch, measured, timers, flush } = setup()
    const a = box("a")
    watch.attach(a)
    expect(watch.current()).toBe(a)
    a.onLifecyclePass!()
    a.onLifecyclePass!()
    expect(timers).toHaveLength(1)
    expect(measured).toEqual([])
    flush()
    expect(measured).toEqual(["a"])
    a.onLifecyclePass!()
    flush()
    expect(measured).toEqual(["a", "a"])
  })

  test("a detached box is never measured again, even by a timer already set", () => {
    const { watch, measured, timers, flush } = setup()
    const a = box("a")
    const detach = watch.attach(a)
    a.onLifecyclePass!()
    detach()
    flush()
    expect(measured).toEqual([])
    expect(a.onLifecyclePass).toBeNull()
    expect(watch.current()).toBeUndefined()
    expect(timers).toHaveLength(0)
  })

  test("hidden and shown again: the new box is measured as the first one was", () => {
    const { watch, measured, flush } = setup()
    const a = box("a")
    const detach = watch.attach(a)
    a.onLifecyclePass!()
    flush()
    detach()
    const b = box("b")
    watch.attach(b)
    expect(watch.current()).toBe(b)
    b.onLifecyclePass!()
    flush()
    b.onLifecyclePass!()
    flush()
    expect(measured).toEqual(["a", "b", "b"])
  })

  test("detaching an old box after a new one came keeps the new one", () => {
    const { watch, measured, flush } = setup()
    const a = box("a")
    const detachA = watch.attach(a)
    const b = box("b")
    watch.attach(b)
    detachA()
    expect(watch.current()).toBe(b)
    b.onLifecyclePass!()
    flush()
    expect(measured).toEqual(["b"])
  })

  test("a measurement that throws stays inside and the next paint measures again", () => {
    let fail = true
    const { watch, measured, flush } = setup(() => {
      if (fail) throw new Error("boom")
    })
    const a = box("a")
    watch.attach(a)
    a.onLifecyclePass!()
    expect(() => flush()).not.toThrow()
    fail = false
    a.onLifecyclePass!()
    flush()
    expect(measured).toEqual(["a", "a"])
    expect(problems().get("tui.grid.size")).toBe("Error: failed")
  })
})

describe("themeColor", () => {
  const theme = { text: { muted: { r: 0.5 }, feedback: { warning: { base: { r: 1 } } } } }
  test("the theme's colour", () => {
    expect(themeColor(() => theme, (t) => t.text.muted, "muted")).toBe(theme.text.muted)
    expect(themeColor(() => theme, (t) => t.text.feedback.warning.base, "warning")).toBe(theme.text.feedback.warning.base)
  })
  test("a fixed colour when the theme or the colour can't be read, and the failure is recorded", () => {
    const missing = { text: {} } as unknown as typeof theme
    expect(themeColor(() => missing, (t) => t.text.muted, "muted")).toBe(FALLBACK_COLOR.muted)
    expect(themeColor(() => missing, (t) => t.text.feedback.warning.base, "warning")).toBe(FALLBACK_COLOR.warning)
    expect(themeColor(() => { throw new Error("boom") }, (t: typeof theme) => t.text.muted, "base")).toBe(FALLBACK_COLOR.base)
    expect(problems().get("tui.grid.color")).toBeDefined()
    expect(themeColor(() => theme, () => null, "faint")).toBe(FALLBACK_COLOR.faint)
  })
  test("the fixed colours are hex colours", () => {
    for (const color of Object.values(FALLBACK_COLOR)) expect(color).toMatch(/^#[0-9a-f]{6}$/)
  })
})
