import { expect, test } from "vitest"
import { buildModel } from "../src/model/build"
import type { CompactionInput, PendingInput } from "../src/model/types"
import { clampFocus, MAX_SLOTS, MIN_SLOTS, slotsFor, windowItems, type Entry } from "../src/model/window"

/** A session with `count` messages, number n created at n × 1000. */
const session = (count: number, compactions: readonly CompactionInput[] = [], pending: readonly PendingInput[] = []) =>
  buildModel({
    users: Array.from({ length: count }, (_, index) => ({ id: `msg_${index + 1}`, created: (index + 1) * 1000, text: `message ${index + 1}`, files: 0 })),
    compactions,
    pending,
    child: false,
  }).items

const show = (entries: readonly Entry[]) =>
  entries.map((entry) => (entry.kind === "waypoint" ? String(entry.number) : entry.kind === "gap" ? "…" : entry.kind === "compaction" ? "═" : "?")).join(" ")
const gaps = (entries: readonly Entry[]) => entries.filter((entry) => entry.kind === "gap")

test("a list that fits is returned as it is", () => {
  const items = session(9)
  expect(windowItems(items, 4, 9)).toBe(items)
})

test("near the start the window is the first messages, a gap and the last one", () => {
  const items = session(87)
  expect(show(windowItems(items, 0, 9))).toBe("1 2 3 4 5 6 7 … 87")
  expect(show(windowItems(items, 4, 9))).toBe("1 2 3 4 5 6 7 … 87")
})

test("further in, the window surrounds the focus between two gaps", () => {
  const items = session(87)
  expect(show(windowItems(items, 5, 9))).toBe("1 … 4 5 6 7 8 … 87")
  expect(show(windowItems(items, 13, 9))).toBe("1 … 12 13 14 15 16 … 87")
  expect(show(windowItems(items, 81, 9))).toBe("1 … 80 81 82 83 84 … 87")
})

test("near the end the window is the first message, a gap and the last ones", () => {
  const items = session(87)
  expect(show(windowItems(items, 82, 9))).toBe("1 … 81 82 83 84 85 86 87")
  expect(show(windowItems(items, 86, 9))).toBe("1 … 81 82 83 84 85 86 87")
})

test("a gap says which messages it hides and where pressing it leads", () => {
  expect(gaps(windowItems(session(87), 13, 9))).toEqual([
    { kind: "gap", id: "head", from: 2, to: 11, target: 8 },
    { kind: "gap", id: "tail", from: 17, to: 86, target: 18 },
  ])
  expect(gaps(windowItems(session(87), 0, 9))).toEqual([{ kind: "gap", id: "tail", from: 8, to: 86, target: 9 }])
  expect(gaps(windowItems(session(87), 86, 9))).toEqual([{ kind: "gap", id: "head", from: 2, to: 80, target: 77 }])
})

test("pressing a gap shows the messages next to the ones that were showing", () => {
  const items = session(87)
  const tail = gaps(windowItems(items, 13, 9))[1] as Extract<Entry, { kind: "gap" }>
  expect(show(windowItems(items, tail.target, 9))).toBe("1 … 17 18 19 20 21 … 87")
  const head = gaps(windowItems(items, 13, 9))[0] as Extract<Entry, { kind: "gap" }>
  expect(show(windowItems(items, head.target, 9))).toBe("1 … 7 8 9 10 11 … 87")
})

test("the window always fills its slots, and a gap never hides a single message", () => {
  for (const count of [10, 11, 12, 13, 30]) {
    const items = session(count)
    for (let focus = 0; focus < count; focus++) {
      const entries = windowItems(items, focus, 9)
      expect(entries, `${count} messages, focus ${focus}`).toHaveLength(9)
      for (const gap of gaps(entries)) if (gap.kind === "gap") expect(gap.to - gap.from, `${count} messages, focus ${focus}`).toBeGreaterThanOrEqual(1)
      expect(show(entries)).toContain(String(focus + 1))
    }
  }
})

test("a focus outside the list is brought back into it", () => {
  const items = session(87)
  expect(show(windowItems(items, -5, 9))).toBe("1 2 3 4 5 6 7 … 87")
  expect(show(windowItems(items, 500, 9))).toBe("1 … 81 82 83 84 85 86 87")
  expect(show(windowItems(items, Number.NaN, 9))).toBe("1 2 3 4 5 6 7 … 87")
})

test("with five slots the window is one message between two gaps", () => {
  const items = session(87)
  expect(show(windowItems(items, 13, 5))).toBe("1 … 14 … 87")
  expect(show(windowItems(items, 0, 5))).toBe("1 2 3 … 87")
  expect(show(windowItems(items, 86, 5))).toBe("1 … 85 86 87")
})

test("a compaction shows only between two messages that both show", () => {
  const items = session(87, [{ id: "msg_c", created: 13_500, status: "completed", reason: "auto" }])
  expect(show(windowItems(items, 13, 9))).toBe("1 … 12 13 ═ 14 15 16 … 87")
  expect(show(windowItems(items, 40, 9))).toBe("1 … 39 40 41 42 43 … 87")
  // Message 16 shows and 17 does not: the line would sit against the gap.
  const edge = session(87, [{ id: "msg_c", created: 16_500, status: "completed", reason: "auto" }])
  expect(show(windowItems(edge, 13, 9))).toBe("1 … 12 13 14 15 16 … 87")
})

test("a compaction before the first message or after the last one still shows", () => {
  const before = session(87, [{ id: "msg_c", created: 500, status: "completed", reason: "manual" }])
  expect(show(windowItems(before, 40, 9))).toBe("═ 1 … 39 40 41 42 43 … 87")
  const after = session(87, [{ id: "msg_c", created: 99_000, status: "running", reason: "auto" }])
  expect(show(windowItems(after, 40, 9))).toBe("1 … 39 40 41 42 43 … 87 ═")
})

test("pending prompts stay at the end, outside the slots", () => {
  const items = session(87, [], [{ id: "msg_p", delivery: "queue", text: "later" }])
  expect(show(windowItems(items, 40, 9))).toBe("1 … 39 40 41 42 43 … 87 ?")
})

test("the slots follow the height, between five and nine", () => {
  expect(MAX_SLOTS).toBe(9)
  expect(MIN_SLOTS).toBe(5)
  expect(slotsFor(300, 26)).toBe(9)
  expect(slotsFor(200, 26)).toBe(7)
  expect(slotsFor(150, 26)).toBe(5)
  expect(slotsFor(-10, 26)).toBe(5)
  expect(slotsFor(Number.NaN, 26)).toBe(5)
  expect(slotsFor(300, 0)).toBe(5)
})

test("the focus is clamped to the positions that give different windows", () => {
  expect(clampFocus(87, 9, 0)).toBe(4)
  expect(clampFocus(87, 9, 40)).toBe(40)
  expect(clampFocus(87, 9, 86)).toBe(82)
  expect(clampFocus(87, 9, Number.NaN)).toBe(4)
  // A list that fits has one window: any position inside it will do.
  expect(clampFocus(4, 9, 10)).toBe(3)
  expect(clampFocus(0, 9, 3)).toBe(0)
})
