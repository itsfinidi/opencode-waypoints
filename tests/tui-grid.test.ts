import { describe, expect, test } from "vitest"
import { problems } from "../src/guard"
import { buildModel } from "../src/model/build"
import type { Marks } from "../src/model/marks"
import type { CompactionInput, Model, PendingInput, UserInput } from "../src/model/types"
import { MIN_SLOTS } from "../src/model/window"
import { cellWidth, cut, focusOf, FALLBACK_COLOR, gridLayout, gridRows, gridSize, itemAt, placeTip, themeColor, watchBox, type GridCell, type GridLine } from "../src/tui/grid"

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

/** One text per line: a row as it is drawn, each cell with the column after it, or a line's kind. */
const show = (lines: readonly GridLine[]) => lines.map((line) => (line.kind === "cells" ? line.cells.map((cell) => cell.label + (cell.after ? "│" : " ")).join("") : `-${line.kind}-`))
const cells = (lines: readonly GridLine[]) => lines.flatMap((line) => (line.kind === "cells" ? line.cells : []))
const waypoint = (cell: GridCell | undefined) => (cell?.kind === "waypoint" ? cell : undefined)

describe("cellWidth", () => {
  test("two digits at least, with a column at each side", () => {
    expect(cellWidth(5)).toBe(4)
    expect(cellWidth(99)).toBe(4)
    expect(cellWidth(230)).toBe(5)
    expect(cellWidth(1000)).toBe(6)
  })
})

describe("gridLayout", () => {
  test("every cell has one column after it: seven to a row, six from message 100 on", () => {
    // The sidebar's content is 37 columns wide (OpenCode 2.6.6 at 160×45), 35 rows from the header to its footer.
    expect(gridLayout(37, 35, 99)).toEqual({ perRow: 7, slots: 7 * 33, rows: 33 })
    expect(gridLayout(37, 35, 230)).toEqual({ perRow: 6, slots: 6 * 33, rows: 33 })
    expect(gridLayout(37, 35, 1000)).toEqual({ perRow: 5, slots: 5 * 33, rows: 33 })
  })

  test("4-digit numbers widen every cell", () => {
    const lines = gridRows(model(users(1000)), NO_MARKS, false, 999, gridLayout(37, 35, 1000), never)
    for (const cell of cells(lines)) expect(cell.label).toHaveLength(6)
    for (const line of show(lines)) expect(line.length).toBeLessThanOrEqual(37)
    expect(show(lines).at(-1)).toMatch(/ 1000 {2}$/)
    expect(cells(lines)[0]!.label).toBe("    1 ")
  })

  test("tiny sidebar still gives MIN_SLOTS", () => {
    for (const [width, height] of [[3, 2], [0, 0], [Number.NaN, Number.NaN], [-5, -5]] as const) expect(gridLayout(width, height, 230)).toEqual({ perRow: 1, slots: MIN_SLOTS, rows: 0 })
  })
})

describe("gridRows", () => {
  const roomy = { perRow: 7, slots: 100 }
  const split = (list: readonly UserInput[], before: number, over: Partial<CompactionInput> = {}): CompactionInput => ({ id: "msg_c", created: list[before - 1]!.created - 1, status: "completed", reason: "auto", ...over })

  test("fills rows of perRow, every number under the one above", () => {
    expect(show(gridRows(model(users(9)), NO_MARKS, false, 0, { perRow: 4, slots: 100 }, never))).toEqual(["  1    2    3    4  ", "  5    6    7    8  ", "  9  "])
  })

  test("a session of one day has no day in its grid", () => {
    expect(gridRows(model(users(6)), NO_MARKS, false, 0, roomy, never).map((line) => line.kind)).toEqual(["cells"])
  })

  test("with several days each has its name over its messages, the first too", () => {
    const m = model(users(6, (n) => (n <= 2 ? 20 : 21)))
    const lines = gridRows(m, NO_MARKS, false, 0, { perRow: 4, slots: 100 }, never)
    expect(show(lines)).toEqual(["-day-", "  1    2  ", "-day-", "  3    4    5    6  "])
    expect(lines[0]).toEqual({ kind: "day", created: at(20, 0) })
    expect(lines[2]).toEqual({ kind: "day", created: at(21, 2) })
  })

  test("after a gap the messages are never under the name of another day", () => {
    // 1 is on the 20th; the change of day is among the messages the gap hides.
    const m = model(users(60, (n) => (n <= 10 ? 20 : 21)))
    const lines = gridRows(m, NO_MARKS, false, 59, { perRow: 7, slots: 7 }, never)
    expect(show(lines)).toEqual(["-day-", "  1    ‹  ", "-day-", " 56   57   58   59   60  "])
    expect(lines[2]).toEqual({ kind: "day", created: at(21, 55) })
  })

  test("a day that starts at a row's end leaves no empty row", () => {
    const m = model(users(8, (n) => (n <= 4 ? 20 : 21)))
    expect(show(gridRows(m, NO_MARKS, false, 0, { perRow: 4, slots: 100 }, never))).toEqual(["-day-", "  1    2    3    4  ", "-day-", "  5    6    7    8  "])
  })

  test("a compaction goes in the column between its two messages and moves none", () => {
    const list = users(5)
    const lines = gridRows(model(list, [split(list, 4)]), NO_MARKS, false, 0, roomy, never)
    expect(show(lines)).toEqual(["  1    2    3 │  4    5  "])
    expect(cells(lines)[2]!.after).toEqual({ id: "msg_c", status: "completed", reason: "auto", created: list[3]!.created - 1 })
    expect(itemAt(lines, "msg_c")).toEqual({ item: cells(lines)[2]!.after, line: 0, column: 2 * 5 + 4 })
    expect(itemAt(lines, "msg_other")).toBeUndefined()
    expect(itemAt(lines, undefined)).toBeUndefined()
  })

  test("a compaction at a row's end, before a new day or after the last message stays with the message before it", () => {
    const list = users(5)
    expect(show(gridRows(model(list, [split(list, 4)]), NO_MARKS, false, 0, { perRow: 3, slots: 100 }, never))).toEqual(["  1    2    3 │", "  4    5  "])
    const days = users(4, (n) => (n <= 2 ? 20 : 21))
    expect(show(gridRows(model(days, [split(days, 3)]), NO_MARKS, false, 0, roomy, never))).toEqual(["-day-", "  1    2 │", "-day-", "  3    4  "])
    const running: CompactionInput = { id: "msg_c", created: list[4]!.created + 1, status: "running", reason: "manual" }
    const last = gridRows(model(list, [running]), NO_MARKS, false, 0, roomy, never)
    expect(show(last)).toEqual(["  1    2    3    4    5 │"])
    expect(cells(last).at(-1)!.after?.status).toBe("running")
  })

  test("the days take rows of their own: fewer messages, so the grid stays in its height", () => {
    // Ten days of six messages.
    const m = model(users(60, (n) => 1 + Math.floor((n - 1) / 6)))
    const layout = { perRow: 6, slots: 60, rows: 10 }
    const lines = gridRows(m, NO_MARKS, false, 59, layout, never)
    expect(lines.length).toBeLessThanOrEqual(10)
    expect(show(lines).join("")).toContain(" 60 ")
    expect(cells(lines).some((cell) => cell.kind === "gap")).toBe(true)
    // Not even the fewest fit: they are drawn all the same.
    expect(cells(gridRows(m, NO_MARKS, false, 59, { ...layout, rows: 1 }, never))).toHaveLength(MIN_SLOTS)
  })

  test("pending squares have no number", () => {
    const m = model(users(3), [], [{ id: "msg_p", delivery: "queue", text: "later" }])
    const lines = gridRows(m, NO_MARKS, false, 0, roomy, never)
    expect(show(lines)).toEqual(["  1    2    3    ·  "])
    const pending = cells(lines).at(-1)!
    expect(pending).toEqual({ kind: "pending", id: "msg_p", label: "  · " })
    expect("number" in pending).toBe(false)
    // Three-digit cells: the dot keeps the width.
    const wide = gridRows(model(users(150), [], [{ id: "msg_p", delivery: "steer", text: "now" }]), NO_MARKS, false, 149, { perRow: 7, slots: 9 }, never)
    expect(cells(wide).at(-1)).toEqual({ kind: "pending", id: "msg_p", label: "  ·  " })
  })

  test("gap cell keeps the cell width", () => {
    const lines = gridRows(model(users(230)), NO_MARKS, false, 229, { perRow: 7, slots: 14 }, never)
    expect(show(lines)).toEqual(["   1    ‹    219   220   221   222   223  ", " 224   225   226   227   228   229   230  "])
    const gap = cells(lines)[1]!
    expect(gap).toEqual({ kind: "gap", id: "head", from: 2, to: 218, target: expect.any(Number), hides: expect.objectContaining({ marked: 0, compactions: 0 }), label: "  ‹  " })
    for (const cell of cells(lines)) expect(cell.label).toHaveLength(cellWidth(230))
    // Two-digit and four-digit cells.
    expect(cells(gridRows(model(users(50)), NO_MARKS, false, 0, { perRow: 7, slots: 9 }, never)).find((cell) => cell.kind === "gap")!.label).toBe("  › ")
    expect(cells(gridRows(model(users(1200)), NO_MARKS, false, 0, { perRow: 7, slots: 9 }, never)).find((cell) => cell.kind === "gap")!.label).toBe("   ›  ")
  })

  test("the arrows go page by page, back and forth, and say what they hide", () => {
    const list = users(230)
    const m = model(list, [split(list, 4)])
    const layout = { perRow: 7, slots: 63 }
    const page = (focus: number) => gridRows(m, { version: 1, marks: { [id(3)]: "red", [id(100)]: "blue" } }, false, focus, layout, never)
    const gap = (lines: readonly GridLine[], side: string) => cells(lines).find((cell) => cell.kind === "gap" && cell.id === side) as Extract<GridCell, { kind: "gap" }> | undefined
    const numbers = (lines: readonly GridLine[]) => cells(lines).flatMap((cell) => (cell.kind === "waypoint" ? [cell.number] : [])).slice(1, -1)
    const latest = page(229)
    expect(gap(latest, "tail")).toBeUndefined()
    const back = gap(latest, "head")!
    expect(back.label.trim()).toBe("‹")
    expect(back.hides).toMatchObject({ marked: 2, compactions: 1 })
    expect(itemAt(latest, "head")).toEqual({ item: back, line: 0, column: 6 })
    // The page before ends where this one starts, and its › comes back to it.
    const before = page(back.target)
    expect(numbers(before).at(-1)).toBe(back.to)
    const forth = gap(before, "tail")!
    expect(forth.label.trim()).toBe("›")
    expect(numbers(page(forth.target))[0]).toBe(forth.from)
  })

  test("gap target moves the window", () => {
    const m = model(users(230))
    const layout = { perRow: 7, slots: 14 }
    const gap = cells(gridRows(m, NO_MARKS, false, 229, layout, never)).find((cell) => cell.kind === "gap")
    expect(gap?.kind).toBe("gap")
    if (gap?.kind !== "gap") return
    const moved = show(gridRows(m, NO_MARKS, false, gap.target, layout, never))
    expect(moved.join("")).toContain(" 213 ")
    expect(moved.join("")).not.toContain(" 219 ")
  })

  test("only marked keeps their numbers", () => {
    const m = model(users(120))
    const marks: Marks = { version: 1, marks: { [id(7)]: "red", [id(42)]: "blue", [id(118)]: "green" } }
    const lines = gridRows(m, marks, true, 0, roomy, never)
    expect(show(lines)).toEqual(["   7    42   118  "])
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
    expect(waypoint(cells(lines)[1])).toEqual({ kind: "waypoint", id: id(2), number: 2, label: "  2 ", dim: true })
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

describe("placeTip", () => {
  const under = { line: 0, column: 6 }
  test("goes on the row under what it is about, from its column, and over it at the last row", () => {
    // Row 0 is the header, and line n is on row n + 1.
    expect(placeTip("Today", under, 33, 37)).toEqual({ text: " Today ", top: 2, left: 6 })
    expect(placeTip("Today", { line: 32, column: 6 }, 33, 37)).toEqual({ text: " Today ", top: 32, left: 6 })
    expect(placeTip("Today", under, 1, 37)).toEqual({ text: " Today ", top: 0, left: 6 })
  })
  test("never leaves the grid's width: it moves left, then loses its margins, then its last words", () => {
    expect(placeTip("Show messages 2 to 34", { line: 0, column: 30 }, 33, 37)).toEqual({ text: " Show messages 2 to 34 ", top: 2, left: 14 })
    const whole = "Context compacted manually · 10:32 AM"
    expect(placeTip(whole, under, 33, 37)).toEqual({ text: whole, top: 2, left: 0 })
    expect(placeTip(whole, under, 33, 36)).toEqual({ text: "Context compacted manually · 10:32 …", top: 2, left: 0 })
  })
})

describe("cut", () => {
  test("a text that fits is left as it is", () => {
    expect(cut("Today", 5)).toBe("Today")
    expect(cut("", 5)).toBe("")
  })
  test("one that does not ends at its last whole word, never through a time", () => {
    // Seen in the terminal at 160×45 (a 37-column slot): cut anywhere, it read "6:35" without its PM.
    expect(cut("Context compacted automatically · 6:35 PM", 37)).toBe("Context compacted automatically …")
    expect(cut("Context compacted manually · 6:35 PM", 35)).toBe("Context compacted manually · 6:35 …")
    expect(cut("Context compacted automatically", 9)).toBe("Context …")
    // A first word too long is cut between characters.
    expect(cut("abcdefghij", 5)).toBe("abc …")
    expect(cut("abc", 1)).toBe("…")
    expect(cut("Today", 0)).toBe("")
    expect(cut("Today", Number.NaN)).toBe("")
  })
  test("Chinese, Japanese or Korean takes two columns for each of its characters", () => {
    expect(cut("コンテキストを手動で圧縮 · 7:33", 31)).toBe("コンテキストを手動で圧縮 · 7:33")
    expect(cut("コンテキストを手動で圧縮 · 7:33", 17)).toBe("コンテキストを …")
    expect(cut("컨텍스트 수동 압축됨 · 오후 7:34", 18)).toBe("컨텍스트 수동 …")
  })
})

describe("gridSize", () => {
  test("measured: the rows from the grid's top down to the sidebar's footer", () => {
    // Seen in the terminal (2.6.6): at 160×45 the grid starts on row 8 (0-based) and 35 rows fill it
    // exactly with gridLayout's spare row; at 160×24, 14.
    expect(gridSize(45, { width: 37, top: 8 })).toEqual({ width: 37, rows: 35 })
    expect(gridSize(24, { width: 37, top: 8 })).toEqual({ width: 37, rows: 14 })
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
