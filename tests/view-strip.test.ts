import { expect, test, vi } from "vitest"
import type { MarkColor, Marks } from "../src/model/marks"
import type { Item } from "../src/model/types"
import { windowItems, type Entry, type Gap } from "../src/model/window"
import { MARK_HEX } from "../src/view/colors"
import { EDGE, HEADER, strip, stripLength, type StripActions, type StripModel } from "../src/view/strip"
import { byKey, fakeTexts, fakeUi, node, NOW, walk, type FakeNode } from "./fixtures/ui"

type Waypoint = Extract<Item, { kind: "waypoint" }>
const ui = fakeUi()
const x = fakeTexts()

const waypoint = (number: number, preview = `Question ${number}`): Waypoint => ({ kind: "waypoint", id: `msg_${number}`, number, created: NOW, preview, files: 0 })
const waypoints = (count: number) => Array.from({ length: count }, (_, index) => waypoint(index + 1))
const NO_MARKS: Marks = { version: 1, marks: {} }

const actions = (): StripActions => ({ jump: vi.fn(), menu: vi.fn(), lineMenu: vi.fn(), page: vi.fn(), back: vi.fn(), filter: vi.fn(), hover: vi.fn(), previewHover: vi.fn(), key: vi.fn() })
const model = (entries: readonly Entry[], extra: Partial<StripModel> = {}): StripModel => ({
  entries,
  marks: NO_MARKS,
  onlyMarked: false,
  hasMarks: false,
  canGoBack: false,
  severalDays: false,
  ...extra,
})
const draw = (m: StripModel, a = actions(), look?: typeof HEADER) => node(strip(ui, x, m, a, look))
const keys = (root: FakeNode, prefix: string) => walk(root).map((each) => each.props.key as string | undefined).filter((key): key is string => key?.startsWith(prefix) === true)
const textOf = (root: FakeNode) => walk(root).filter((each) => each.type === "text").map((each) => each.content).join("")

const gap = (hides: Partial<Gap["hides"]> = {}): Gap => ({
  kind: "gap",
  id: "head",
  from: 2,
  to: 9,
  target: 8,
  hides: { days: 0, compactions: 0, marked: 0, colors: [], first: NOW, last: NOW, ...hides },
})

test("strip draws 9 slots for 87 messages around the active one", () => {
  const entries = windowItems(waypoints(87), 40, 9)
  const root = draw(model(entries, { activeID: "msg_41" }))
  const list = byKey(root, "list")!
  expect(list.children.map((child) => child.props.key)).toEqual(["sq:msg_1", "gap:head", "sq:msg_39", "sq:msg_40", "sq:msg_41", "sq:msg_42", "sq:msg_43", "gap:tail", "sq:msg_87"])
  expect(walk(byKey(root, "sq:msg_41")!).find((n) => n.type === "text")?.content).toBe("41")
  expect(byKey(root, "sq:msg_41")!.props.selected).toBe(true)
  expect(byKey(root, "sq:msg_40")!.props.selected).toBeFalsy()
})

test("each pressable thing is a frame", () => {
  const entries: Entry[] = [waypoint(1), gap(), waypoint(10)]
  const root = draw(model(entries, { canGoBack: true, hasMarks: true }))
  for (const key of ["sq:msg_1", "gap:head", "sq:msg_10", "back:on", "star:on"]) expect(byKey(root, key)!.type, key).toBe("frame")
})

test("a square jumps on a press and opens the menu where the pointer is", () => {
  const a = actions()
  const square = byKey(draw(model(waypoints(3)), a), "sq:msg_2")!
  square.props.onPress({ kind: "press" })
  expect(a.jump).toHaveBeenCalledWith("msg_2")
  square.props.onContextMenu({ kind: "press", x: 812, y: 340 })
  expect(a.menu).toHaveBeenCalledWith("msg_2", 812, 340)
  expect(square.props.help).toBeUndefined()
})

test("a marked square's name says its colour; an unmarked one's only its number", () => {
  const marks: Marks = { version: 1, marks: { msg_1: "red", msg_2: "orange", msg_3: "green", msg_4: "blue", msg_5: "purple", msg_6: "pink" as MarkColor } }
  const root = draw(model(waypoints(7), { marks, activeID: "msg_3" }))
  expect(waypoints(7).map(({ id }) => byKey(root, `sq:${id}`)!.props.label)).toEqual([
    "Message 1, marked red",
    "Message 2, marked orange",
    "Message 3, marked green",
    "Message 4, marked blue",
    "Message 5, marked purple",
    // A colour this version does not know draws no mark, so none is announced.
    "Message 6",
    "Message 7",
  ])
})

test("a mark's name comes first in the card, with the mark's colour, and ends the square's name", () => {
  const marks: Marks = { version: 1, marks: { msg_2: "purple" } }
  const root = draw(model(waypoints(3), { marks, names: { msg_2: "Decision: use SQLite", msg_3: "No mark" }, preview: { id: "msg_2", reply: "Sample reply" } }))
  const square = byKey(root, "sq:msg_2")!
  expect(square.props.label).toBe("Message 2, marked purple: Decision: use SQLite")
  const card = walk(square).find((n) => n.type === "tooltip")!.children[1]!
  const [first] = card.children
  expect(textOf(first!)).toBe("Decision: use SQLite")
  expect(walk(first!).some((n) => n.type === "box" && n.props.fill === MARK_HEX.purple.fill)).toBe(true)
  expect(textOf(card)).toContain("You · #2")
  // A name without its mark is not shown.
  const other = draw(model(waypoints(3), { marks, names: { msg_3: "No mark" }, preview: { id: "msg_3", reply: undefined } }))
  expect(textOf(other)).not.toContain("No mark")
  expect(byKey(other, "sq:msg_3")!.props.label).toBe("Message 3")
  // A name goes only where it is read: never into a key.
  expect(walk(root).some((n) => String(n.props.key ?? "").includes("SQLite"))).toBe(false)
})

test("scrolling builds no hidden cards, and hover builds only the current card", () => {
  const entries = waypoints(9)
  expect(walk(draw(model(entries))).filter((n) => n.type === "tooltip" && n.props.open === true)).toHaveLength(0)
  const hovered = draw(model(entries, { preview: { id: "msg_1", reply: undefined } }))
  expect(walk(hovered).filter((n) => n.type === "tooltip" && n.props.open === true)).toHaveLength(1)
  expect(textOf(hovered)).toContain("Question 1")
  expect(textOf(hovered)).not.toContain("Assistant")
})

test("the native preview keeps the square as its interactive anchor and limits both sections", () => {
  const root = draw(model(waypoints(3), { preview: { id: "msg_2", reply: "Sample reply" } }))
  const square = byKey(root, "sq:msg_2")!
  const tip = walk(square).find((n) => n.type === "tooltip")
  expect(tip?.props.side).toBe("left")
  const card = tip!.children[1]!
  expect(textOf(card)).toContain("You · #2")
  expect(textOf(card)).toContain("14:32")
  expect(textOf(card)).toContain("Assistant")
  expect(walk(card).find((n) => n.content === "Question 2")?.props.maxLines).toBe(3)
  expect(walk(card).find((n) => n.content === "Sample reply")?.props.maxLines).toBe(4)
  expect(textOf(byKey(root, "sq:msg_1")!)).not.toContain("Assistant")
})

test("a prompt with only an attachment keeps the count and no empty text block", () => {
  const root = draw(model([{ ...waypoint(1, ""), files: 1 }], { preview: { id: "msg_1", reply: undefined } }))
  expect(textOf(root)).toContain("1 attachment")
  expect(walk(root).some((n) => n.content === "")).toBe(false)
})

test("plain preview stays available without a tooltip component", () => {
  const root = node(strip({ ...ui, tooltip: undefined }, x, model(waypoints(2)), actions()))
  expect(byKey(root, "sq:msg_2")!.props.help).toBe("#2 · 14:32 — Question 2")
  const named = node(strip({ ...ui, tooltip: undefined }, x, model(waypoints(2), { marks: { version: 1, marks: { msg_2: "red" } }, names: { msg_2: "Decision" } }), actions()))
  expect(byKey(named, "sq:msg_2")!.props.help).toBe("Decision\n#2 · 14:32 — Question 2")
})

test("a gap pages to its target", () => {
  const a = actions()
  const root = draw(model([waypoint(1), gap(), waypoint(10)]), a)
  byKey(root, "gap:head")!.props.onPress({ kind: "press" })
  expect(a.page).toHaveBeenCalledWith(8, "head")
  expect(byKey(root, "gap:head")!.props.label).toBe("Show messages 2 to 9")
  // Drawn, not written: three dots in the middle of the square.
  expect(textOf(byKey(root, "gap:head")!)).toBe("")
  expect(walk(byKey(root, "gap:head")!).filter((each) => each.props.w === 2 && each.props.h === 2 && each.props.radius === 1)).toHaveLength(3)
  // Not in the keyboard's way: the arrows go from message to message.
  expect(byKey(root, "gap:head")!.props.focusable).toBeFalsy()
})

/** The colours a gap's dots are painted in, in order: the 3 pt round boxes in it. */
const dots = (root: FakeNode) => walk(root).filter((each) => each.type === "box" && each.props.w === 3 && each.props.h === 3).map((each) => each.props.fill)

test("gap shows up to three mark colours", () => {
  const one = byKey(draw(model([waypoint(1), gap({ marked: 2, colors: ["blue"] }), waypoint(10)])), "gap:head")!
  expect(textOf(one)).toBe("")
  expect(dots(one)).toEqual([MARK_HEX.blue.fill, MARK_HEX.blue.fill, MARK_HEX.blue.fill])

  const three = byKey(draw(model([waypoint(1), gap({ marked: 5, colors: ["red", "green", "purple"] }), waypoint(10)])), "gap:head")!
  expect(dots(three)).toEqual([MARK_HEX.red.fill, MARK_HEX.green.fill, MARK_HEX.purple.fill])

  const many = ["red", "green", "purple", "blue"] as MarkColor[]
  const capped = byKey(draw(model([waypoint(1), gap({ marked: 4, colors: many }), waypoint(10)])), "gap:head")!
  expect(dots(capped)).toEqual([MARK_HEX.red.fill, MARK_HEX.green.fill, MARK_HEX.purple.fill])
})

/** A dotted line is a row of 1 pt boxes; a solid one is a single bar 2 pt high. */
const isDotted = (each: FakeNode) => each.type === "row" && each.children.length > 2 && each.children.every((dot) => dot.type === "box" && dot.props.w === 1 && dot.props.h === 1)
const isSolid = (each: FakeNode) => each.type === "box" && each.children.length === 0 && each.props.h === 2 && each.props.w > 2
const lines = (gapNode: FakeNode) => ({ dotted: walk(gapNode).filter(isDotted).length, solid: walk(gapNode).filter(isSolid).length })

test("gap with a compaction draws a solid line, with a day a dotted one", () => {
  const plain = byKey(draw(model([waypoint(1), gap(), waypoint(10)])), "gap:head")!
  expect(lines(plain)).toEqual({ dotted: 0, solid: 0 })
  const compacted = byKey(draw(model([waypoint(1), gap({ compactions: 1 }), waypoint(10)])), "gap:head")!
  expect(lines(compacted)).toEqual({ dotted: 0, solid: 1 })
  const days = byKey(draw(model([waypoint(1), gap({ days: 2 }), waypoint(10)])), "gap:head")!
  expect(lines(days)).toEqual({ dotted: 1, solid: 0 })
  const both = byKey(draw(model([waypoint(1), gap({ days: 1, compactions: 1, marked: 1, colors: ["orange"] }), waypoint(10)])), "gap:head")!
  expect(lines(both)).toEqual({ dotted: 1, solid: 1 })
})

test("day lines and compaction lines sit between squares with their help", () => {
  const entries: Entry[] = [
    waypoint(1),
    { kind: "compaction", id: "cmp_1", created: new Date(2026, 11, 16, 9, 41).getTime(), status: "completed", reason: "manual" },
    { kind: "day", id: "msg_2", created: NOW },
    waypoint(2),
    { kind: "compaction", id: "cmp_2", created: NOW, status: "running", reason: "auto" },
  ]
  const root = draw(model(entries))
  expect(byKey(root, "list")!.children.map((child) => child.props.key)).toEqual(["sq:msg_1", "cmp:cmp_1", "day:msg_2", "sq:msg_2", "cmp:cmp_2"])
  expect(byKey(root, "cmp:cmp_1")!.props.label).toBe("Context compacted manually · 09:41")
  expect(byKey(root, "day:msg_2")!.props.label).toBe("Today")
  expect(walk(byKey(root, "day:msg_2")!).some(isDotted)).toBe(true)
  expect(walk(byKey(root, "cmp:cmp_1")!).some(isSolid)).toBe(true)
  expect(byKey(root, "cmp:cmp_1")!.props.opacity ?? 1).toBe(1)
  expect(byKey(root, "cmp:cmp_2")!.props.opacity).toBeLessThan(1)
  expect(byKey(root, "cmp:cmp_2")!.props.label).toBe("Compacting the context…")
})

test("a line has room of its own between two squares", () => {
  const entries: Entry[] = [waypoint(1), waypoint(2), { kind: "day", id: "msg_3", created: NOW }, waypoint(3), gap()]
  const list = byKey(draw(model(entries)), "list")!
  expect(list.children.map((child) => [child.props.key, child.props.mt ?? 0, child.props.h])).toEqual([
    ["sq:msg_1", 0, 22],
    ["sq:msg_2", 4, 22],
    ["day:msg_3", 0, 12],
    ["sq:msg_3", 0, 22],
    ["gap:head", 4, 22],
  ])
})

test("the compaction line is as visible as the day line's dots", () => {
  const root = draw(model([waypoint(1), { kind: "compaction", id: "cmp_1", created: NOW, status: "completed", reason: "manual" }, waypoint(2)]))
  const bar = walk(byKey(root, "cmp:cmp_1")!).find(isSolid)!
  expect(bar.props.fill).toBe("text-muted")
  expect(bar.props.w).toBe(18)
})

test("stripHeight counts ↩, ★, squares, spaces and lines", () => {
  const entries: Entry[] = [waypoint(1), waypoint(2), { kind: "day", id: "msg_3", created: NOW }, waypoint(3), gap()]
  // ↩ 22 + 4 + (22 + 4+22 + 12 + 22 + 4+22) + 4 + ★ 22
  expect(stripLength(entries)).toBe(160)
  expect(stripLength([])).toBe(52)
  expect(stripLength([null, 7, { kind: "other" }])).toBe(52)
})

test("only arriving squares enter animated, and only then do rows animate their place", () => {
  const entries: Entry[] = [waypoint(1), { kind: "day", id: "msg_2", created: NOW }, waypoint(2), waypoint(3)]
  const still = byKey(draw(model(entries)), "list")!
  expect(still.children.every((child) => child.props.enter === undefined && child.props.layout === undefined)).toBe(true)
  const list = byKey(draw(model(entries, { arriving: ["msg_3"] })), "list")!
  expect(byKey(list, "sq:msg_3")!.props.enter).toBe("fade slide-up spring:0.4")
  expect(byKey(list, "sq:msg_2")!.props.enter).toBeUndefined()
  expect(list.children.every((child) => child.props.layout === true)).toBe(true)
  // The strip is centred in its column and grows with the square: ↩, the list and ★ slide too.
  const root = draw(model(entries, { arriving: ["msg_3"], canGoBack: true, hasMarks: true }))
  expect(["back:on", "list", "star:on"].map((key) => byKey(root, key)!.props.layout)).toEqual([true, true, true])
  const calm = draw(model(entries, { canGoBack: true, hasMarks: true }))
  expect(["back:on", "list", "star:on"].map((key) => byKey(calm, key)!.props.layout)).toEqual([undefined, undefined, undefined])
  const empty = draw(model(entries, { arriving: ["msg_3"] }))
  expect(["back:off", "star:off"].map((key) => byKey(empty, key)!.props.layout)).toEqual([true, true])
  // Anything but an array of ids animates nothing.
  const odd = byKey(draw(model(entries, { arriving: "msg_3" as unknown as string[] })), "list")!
  expect(odd.children.every((child) => child.props.enter === undefined && child.props.layout === undefined)).toBe(true)
})

test("back square only after a jump", () => {
  const a = actions()
  expect(byKey(draw(model(waypoints(3))), "back:on")).toBeUndefined()
  const back = byKey(draw(model(waypoints(3), { canGoBack: true }), a), "back:on")!
  expect(back.props.help).toBe("Go back to where you were")
  back.props.onPress({ kind: "press" })
  expect(a.back).toHaveBeenCalledOnce()
})

test("back and star keep their place when they are not there, so no square moves", () => {
  const without = draw(model(waypoints(3)))
  const withBoth = draw(model(waypoints(3), { canGoBack: true, hasMarks: true }))
  expect(without.children.map((child) => child.props.key)).toEqual(["back:off", "list", "star:off"])
  expect(withBoth.children.map((child) => child.props.key)).toEqual(["back:on", "list", "star:on"])
  expect(byKey(without, "back:off")!.props).toMatchObject({ w: 22, h: 22 })
  expect(byKey(without, "back:off")!.props.onPress).toBeUndefined()
})

test("star only with marks", () => {
  const a = actions()
  expect(byKey(draw(model(waypoints(3))), "star:on")).toBeUndefined()
  const star = byKey(draw(model(waypoints(3), { hasMarks: true }), a), "star:on")!
  expect(star.props.help).toBe("Show only marked messages")
  star.props.onPress({ kind: "press" })
  expect(a.filter).toHaveBeenCalledOnce()
  expect(byKey(draw(model(waypoints(3), { hasMarks: true, onlyMarked: true })), "star:on")!.props.help).toBe("Show all messages")
})

test("keys never contain message text", () => {
  const texts = ["key: value with spaces", "sq:msg_1", "a/b c:d", "emoji 🎉: yes", ""]
  const entries: Entry[] = [
    ...texts.map((preview, index) => waypoint(index + 1, preview)),
    { kind: "pending", id: "inb_1", delivery: "queue", preview: "later: maybe" },
    { kind: "pending", id: "not safe: id", delivery: "steer", preview: "now" },
  ]
  const root = draw(model(entries, { canGoBack: true, hasMarks: true, cursorID: "msg_2", activeID: "msg_1" }))
  const all = walk(root).map((each) => each.props.key).filter((key) => key !== undefined)
  expect(all.length).toBeGreaterThan(entries.length)
  for (const key of all) {
    if (key === "strip" || key === "list") continue
    expect(key).toMatch(/^(sq|tip|gap|day|cmp|back|star):[A-Za-z0-9_-]*$/)
  }
  expect(new Set(all).size).toBe(all.length)
})

test("a marked square takes its colour, and a ring when it is also the one being read", () => {
  const marks: Marks = { version: 1, marks: { msg_1: "blue", msg_2: "orange" } }
  const root = draw(model(waypoints(3), { marks, hasMarks: true, activeID: "msg_2" }))
  const blue = byKey(root, "sq:msg_1")!
  expect(blue.props.fill).toBe(MARK_HEX.blue.fill)
  expect(walk(blue).find((each) => each.type === "text")!.props.color).toBe(MARK_HEX.blue.text)
  expect(blue.props.outline).toBeUndefined()
  const orange = byKey(root, "sq:msg_2")!
  expect(orange.props.fill).toBe(MARK_HEX.orange.fill)
  expect(orange.props.outline).toBeDefined()
  const plain = byKey(root, "sq:msg_3")!
  expect(plain.props.fill).not.toBe(MARK_HEX.blue.fill)
  expect(plain.props.outline).toBeUndefined()
})

test("a stored mark that is not a colour draws a plain square", () => {
  const marks = { version: 1, marks: { msg_1: "pink" } } as unknown as Marks
  const square = byKey(draw(model(waypoints(2), { marks })), "sq:msg_1")!
  expect(Object.values(MARK_HEX).map((each) => each.fill)).not.toContain(square.props.fill)
})

test("the keyboard cursor draws its own ring, unlike the active and the marked active ones", () => {
  const marks: Marks = { version: 1, marks: { msg_2: "green" } }
  const ring = (cursorID: string, activeID: string) => byKey(draw(model(waypoints(3), { marks, activeID, cursorID })), `sq:${cursorID}`)!.props.outline
  const cursorPlain = ring("msg_1", "msg_3")
  const cursorOnActive = ring("msg_3", "msg_3")
  const cursorOnMarkedActive = ring("msg_2", "msg_2")
  const markedActive = byKey(draw(model(waypoints(3), { marks, activeID: "msg_2" })), "sq:msg_2")!.props.outline
  expect(cursorPlain).toBeDefined()
  expect(cursorOnActive).toBe(cursorPlain)
  expect(cursorOnMarkedActive).toBe(cursorPlain)
  expect(markedActive).toBeDefined()
  expect(markedActive).not.toBe(cursorPlain)
})

test("the list takes the arrow keys and every square takes focus", () => {
  const a = actions()
  const root = draw(model(waypoints(3)), a)
  const list = byKey(root, "list")!
  expect(list.type).toBe("frame")
  expect(list.props).toMatchObject({ role: "list", focusGroup: true, keys: ["ArrowUp", "ArrowDown", "Home", "End", "Enter"] })
  list.props.onKey({ kind: "key-down", keyName: "ArrowDown" })
  expect(a.key).toHaveBeenCalledWith("ArrowDown")
  for (const id of ["msg_1", "msg_2", "msg_3"]) expect(byKey(root, `sq:${id}`)!.props.focusable).toBe(true)
  const noKey = actions()
  byKey(draw(model(waypoints(3)), noKey), "list")!.props.onKey({ kind: "key-down" })
  expect(noKey.key).not.toHaveBeenCalled()
})

test("the strip reports the pointer coming and going", () => {
  const a = actions()
  const root = draw(model(waypoints(3)), a)
  root.props.onHover({ kind: "hover", entered: true })
  root.props.onHover({ kind: "hover", entered: false })
  expect(vi.mocked(a.hover).mock.calls).toEqual([[true], [false]])
})

test("the square being looked for says so", () => {
  const square = byKey(draw(model(waypoints(3), { seeking: 2 })), "sq:msg_2")!
  expect(square.props.help).toBe("Looking for message 2…")
  expect(square.props.loop).toBeDefined()
  expect(byKey(draw(model(waypoints(3), { seeking: 2 })), "sq:msg_1")!.props.loop).toBeUndefined()
})

test("a pending prompt is a quiet square that does nothing", () => {
  const root = draw(model([waypoint(1), { kind: "pending", id: "inb_1", delivery: "queue", preview: "later" }]))
  const pending = byKey(root, "sq:inb_1")!
  expect(pending.props.help).toBe("Queued")
  expect(pending.props.onPress).toBeUndefined()
  expect(pending.props.focusable).toBeFalsy()
})

test("strip never throws, with nothing to draw or with odd input", () => {
  expect(() => draw(model([]))).not.toThrow()
  expect(byKey(draw(model([])), "list")!.children).toEqual([])
  const odd = [waypoint(1, undefined as unknown as string), { ...waypoint(2), created: Number.NaN }, { ...gap(), hides: { ...gap().hides, colors: undefined as unknown as MarkColor[] } }]
  expect(() => draw(model(odd, { marks: { version: 1, marks: null as unknown as Marks["marks"] } }))).not.toThrow()
})

test("handlers given no event at all never throw", () => {
  // The app calls them; an undefined event must not reach it as an exception.
  const a = actions()
  const root = draw(model(waypoints(3)), a)
  expect(() => byKey(root, "list")!.props.onKey(undefined)).not.toThrow()
  expect(() => root.props.onHover(undefined)).not.toThrow()
  expect(() => byKey(root, "sq:msg_2")!.props.onContextMenu(undefined)).not.toThrow()
  expect(a.key).not.toHaveBeenCalled()
  expect(a.hover).toHaveBeenCalledWith(false)
  expect(a.menu).toHaveBeenCalledWith("msg_2", 0, 0)
})

test("in the session's header: a row, with cards and helps below", () => {
  const entries: Entry[] = [
    waypoint(1),
    gap({ days: 1, compactions: 1 }),
    waypoint(10),
    { kind: "day", id: "msg_11", created: NOW },
    waypoint(11),
    { kind: "compaction", id: "cmp_1", created: NOW, status: "completed", reason: "manual" },
    { kind: "pending", id: "inb_1", delivery: "queue", preview: "later" },
  ]
  const extra = { canGoBack: true, hasMarks: true, seeking: 10, preview: { id: "msg_1", reply: "Sample reply" } }
  const root = draw(model(entries, extra), actions(), HEADER)
  expect(root.type).toBe("row")
  expect(byKey(root, "list")!.props.direction).toBe("row")
  expect(root.children.map((child) => child.props.key)).toEqual(["back:on", "list", "star:on"])
  for (const key of ["sq:msg_1", "gap:head", "sq:msg_10", "sq:msg_11", "sq:inb_1"]) expect(byKey(root, key)!.props, key).toMatchObject({ w: 22, h: 22 })
  const sides = (each: FakeNode) => walk(each).flatMap((n) => [n.props.helpSide, n.props.side]).filter(Boolean)
  expect(new Set(sides(root))).toEqual(new Set(["bottom"]))
  expect(new Set(sides(draw(model(entries, extra))))).toEqual(new Set(["left"]))
  // The card hangs from the middle of the square's foot.
  const anchor = byKey(root, "sq:msg_1")!.children.find((child) => child.children.some((each) => each.type === "tooltip"))!
  expect(anchor.props).toMatchObject({ pin: { bottom: 0, left: 11 }, w: 0, h: 0 })
})

/** The points the list's entries take along the row. */
const length = (root: FakeNode) => byKey(root, "list")!.children.reduce((sum, child) => sum + (child.props.w as number) + ((child.props.ml as number | undefined) ?? 0), 0)
const DAY: Entry = { kind: "day", id: "msg_2", created: NOW }
const COMPACTION: Entry = { kind: "compaction", id: "cmp_1", created: NOW, status: "completed", reason: "auto" }

test("in the header the squares are ten points apart, with a line between two of them or without", () => {
  const plain = draw(model([waypoint(1), waypoint(2), waypoint(3)]), actions(), HEADER)
  const lined = draw(model([waypoint(1), DAY, waypoint(2), COMPACTION, waypoint(3)]), actions(), HEADER)
  expect(length(plain)).toBe(3 * 22 + 2 * 10)
  expect(length(lined)).toBe(length(plain))
  for (const key of ["day:msg_2", "cmp:cmp_1"]) expect(byKey(lined, key)!.props, key).toMatchObject({ w: 10, h: 22, center: true })
})

test("in the header a compaction is one short line and a new day two dots, with room at both sides", () => {
  const root = draw(model([waypoint(1), DAY, waypoint(2), COMPACTION, waypoint(3)]), actions(), HEADER)
  expect(byKey(root, "cmp:cmp_1")!.children[0]!.props).toMatchObject({ w: 2, h: 12, radius: 1 })
  const day = byKey(root, "day:msg_2")!.children[0]!
  expect(day.type).toBe("col")
  expect(day.children.map((dot) => [dot.props.w, dot.props.h])).toEqual([[2, 2], [2, 2]])
})

test("in the header the messages are one piece, and ↩ and ★ stand outside it like the app's own icons", () => {
  const entries = [waypoint(1), gap({ days: 1, compactions: 1 }), waypoint(10)]
  const root = draw(model(entries, { canGoBack: true, hasMarks: true }), actions(), HEADER)
  expect(byKey(root, "list")!.props).toMatchObject({ h: 28, fill: "surface-1", border: "border-base", radius: 8 })
  for (const key of ["back:on", "star:on"]) {
    expect(byKey(root, key)!.props, key).toMatchObject({ w: 24, h: 24, hover: "surface-hover" })
    expect(byKey(root, key)!.props.border, key).toBeUndefined()
    expect(byKey(root, key)!.props.fill, key).toBeUndefined()
  }
  // They keep their room when they are not there: the piece stays in the middle.
  const bare = draw(model(entries), actions(), HEADER)
  for (const key of ["back:off", "star:off"]) expect(byKey(bare, key)!.props, key).toMatchObject({ w: 24, h: 24 })
  // The filter shows that it is on.
  expect(byKey(draw(model(entries, { hasMarks: true, onlyMarked: true }), actions(), HEADER), "star:on")!.props.fill).toBe("surface-selected")
  // Only a square that says something has a box of its own.
  expect(byKey(root, "sq:msg_1")!.props.border).toBeUndefined()
  // What a gap hides is in its text; it draws only its dots.
  expect(byKey(root, "gap:head")!.children.filter((each) => each.props.pin && each.props.w !== 0)).toEqual([])
  expect(byKey(root, "gap:head")!.props.label).toContain("1 compaction")
})

test("a number of three or four figures is smaller in the header, so it stays inside its square", () => {
  const sizes = [7, 42, 230, 3000].map((n) => walk(byKey(draw(model([waypoint(n)]), actions(), HEADER), `sq:msg_${n}`)!).find((each) => each.type === "text")!.props.size)
  expect(sizes).toEqual([11, 11, 10, 8])
})

test("stripLength is what the header's row takes from side to side", () => {
  const entries: Entry[] = [waypoint(1), DAY, waypoint(2), COMPACTION, waypoint(3)]
  // ↩ and ★ with their space, the piece's own room at both ends, three squares and two spaces.
  expect(stripLength(entries, HEADER)).toBe(2 * (24 + 6) + 2 * 5 + 3 * 22 + 2 * 10)
})

test("in the header the left and right arrows move too", () => {
  const list = byKey(draw(model(waypoints(3)), actions(), HEADER), "list")!
  expect(list.props.keys).toEqual(["ArrowUp", "ArrowDown", "Home", "End", "Enter", "ArrowLeft", "ArrowRight"])
})

test("every square keeps its card's place drawn closed, so the app forgets a card it dismissed", () => {
  for (const look of [EDGE, HEADER]) {
    const root = node(strip(ui, x, model(waypoints(3), { preview: { id: "msg_2", reply: undefined } }), actions(), look))
    const tips = [1, 2, 3].map((n) => walk(byKey(root, `sq:msg_${n}`)!).filter((each) => each.type === "tooltip"))
    expect(tips.map((each) => each.map((tip) => tip.props.open))).toEqual([[false], [true], [false]])
    // Nothing for the pointer: the square says when to open it. And a closed one has no message in it.
    for (const [tip] of tips) expect(tip!.children[0]!.props).toMatchObject({ w: 0, h: 0 })
    expect(textOf(tips[0]![0]!)).toBe("")
    expect(byKey(root, "sq:msg_1")!.children[0]!.type).toBe("text")
  }
})

test("gaps and lines open their text by themselves, like the cards, and not through the app's help", () => {
  const entries: Entry[] = [waypoint(1), gap(), waypoint(9), { kind: "day", id: "msg_10", created: NOW }, waypoint(10), { kind: "compaction", id: "cmp_1", created: NOW, status: "completed", reason: "auto" }, waypoint(11)]
  const keys = ["gap:head", "day:msg_10", "cmp:cmp_1"]
  for (const key of keys) {
    const a = actions()
    const root = draw(model(entries, { preview: { id: key, reply: undefined } }), a)
    for (const each of keys) {
      const box = byKey(root, each)!
      const tip = walk(box).find((n) => n.type === "tooltip")!
      expect(tip.props.open, `${each} while ${key}`).toBe(each === key)
      expect(textOf(tip)).toBe(each === key ? box.props.label : "")
      expect(box.props.help).toBeUndefined()
      box.props.onHover({ kind: "hover", entered: true })
      expect(a.previewHover).toHaveBeenLastCalledWith(each, true)
    }
  }
  // Without the component the app's own help stays.
  const plain = node(strip({ ...ui, tooltip: undefined }, x, model(entries), actions()))
  for (const key of keys) expect(byKey(plain, key)!.props.help).toBe(byKey(plain, key)!.props.label)
})
