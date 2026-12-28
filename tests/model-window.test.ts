import { expect, test } from "vitest"
import { buildModel } from "../src/model/build"
import { withDays } from "../src/model/days"
import type { MarkColor } from "../src/model/marks"
import type { CompactionInput, PendingInput } from "../src/model/types"
import { clampFocus, MAX_SLOTS, MIN_SLOTS, slotsFor, windowItems, type Entry, type Gap } from "../src/model/window"

/** A session with `count` messages, number n created at n × 1000. */
const session = (count: number, compactions: readonly CompactionInput[] = [], pending: readonly PendingInput[] = []) =>
  buildModel({
    users: Array.from({ length: count }, (_, index) => ({ id: `msg_${index + 1}`, created: (index + 1) * 1000, text: `message ${index + 1}`, files: 0 })),
    compactions,
    pending,
    child: false,
  }).items

/** Ten seconds make a day: in `session(87)` a day starts before messages 10, 20 … 80. */
const dayOf = (created: number) => Math.floor(created / 10_000)

const show = (entries: readonly Entry[]) =>
  entries
    .map((entry) =>
      entry.kind === "waypoint" ? String(entry.number) : entry.kind === "gap" ? "…" : entry.kind === "day" ? "┄" : entry.kind === "compaction" ? "═" : entry.kind === "blank" ? "_" : "?",
    )
    .join(" ")
const gaps = (entries: readonly Entry[]) => entries.filter((entry) => entry.kind === "gap")
/** What the gap before the window or the one after it hides. */
const hides = (entries: readonly Entry[], id: Gap["id"]) => entries.find((entry): entry is Gap => entry.kind === "gap" && entry.id === id)?.hides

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
  expect(gaps(windowItems(session(87), 13, 9))).toMatchObject([
    { kind: "gap", id: "head", from: 2, to: 11, target: 8 },
    { kind: "gap", id: "tail", from: 17, to: 86, target: 18 },
  ])
  expect(gaps(windowItems(session(87), 0, 9))).toMatchObject([{ kind: "gap", id: "tail", from: 8, to: 86, target: 9 }])
  expect(gaps(windowItems(session(87), 86, 9))).toMatchObject([{ kind: "gap", id: "head", from: 2, to: 80, target: 77 }])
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
  for (const items of [before, after]) for (const gap of gaps(windowItems(items, 40, 9))) expect(gap).toMatchObject({ hides: { compactions: 0 } })
})

test("a compaction that does not show is counted by the gap that hides its neighbour", () => {
  const items = session(87, [{ id: "msg_c", created: 13_500, status: "completed", reason: "auto" }])
  // Between 13 and 14, both hidden before the window.
  expect(hides(windowItems(items, 40, 9), "head")).toMatchObject({ compactions: 1 })
  expect(hides(windowItems(items, 40, 9), "tail")).toMatchObject({ compactions: 0 })
  // Between 13 and 14, both showing.
  expect(hides(windowItems(items, 13, 9), "head")).toMatchObject({ compactions: 0 })
  expect(hides(windowItems(items, 13, 9), "tail")).toMatchObject({ compactions: 0 })
  // Between 16, which shows, and 17, the first message after the window.
  const edge = session(87, [{ id: "msg_c", created: 16_500, status: "completed", reason: "auto" }])
  expect(hides(windowItems(edge, 13, 9), "head")).toMatchObject({ compactions: 0 })
  expect(hides(windowItems(edge, 13, 9), "tail")).toMatchObject({ compactions: 1 })
})

test("a gap says how many days start among the messages it hides, and when those were sent", () => {
  const entries = windowItems(withDays(session(87), dayOf), 13, 9)
  expect(show(entries)).toBe("1 … 12 13 14 15 16 … 87")
  expect(hides(entries, "head")).toEqual({ days: 1, compactions: 0, marked: 0, colors: [], first: 2000, last: 11_000 })
  expect(hides(entries, "tail")).toMatchObject({ days: 7, first: 17_000, last: 86_000 })
})

test("a day shows only between two messages that both show", () => {
  const days = withDays(session(87), dayOf)
  const within = windowItems(days, 19, 9)
  expect(show(within)).toBe("1 … 18 19 ┄ 20 21 22 … 87")
  expect(hides(within, "head")).toMatchObject({ days: 1 })
  expect(hides(within, "tail")).toMatchObject({ days: 6 })
  // Message 20 shows and 19 does not: the day would sit against the gap before the window.
  const after = windowItems(days, 21, 9)
  expect(show(after)).toBe("1 … 20 21 22 23 24 … 87")
  expect(hides(after, "head")).toMatchObject({ days: 2 })
  expect(hides(after, "tail")).toMatchObject({ days: 6 })
  // Message 19 shows and 20 does not: against the gap after it.
  const before = windowItems(days, 16, 9)
  expect(show(before)).toBe("1 … 15 16 17 18 19 … 87")
  expect(hides(before, "head")).toMatchObject({ days: 1 })
  expect(hides(before, "tail")).toMatchObject({ days: 7 })
})

test("a gap counts the marked messages it hides and keeps their first three colours", () => {
  const days = withDays(session(87), dayOf)
  const marks: Record<string, MarkColor> = { msg_3: "red", msg_5: "blue", msg_7: "red", msg_9: "green", msg_10: "purple", msg_20: "orange" }
  const entries = windowItems(days, 13, 9, marks)
  expect(hides(entries, "head")).toMatchObject({ marked: 5, colors: ["red", "blue", "green"] })
  expect(hides(entries, "tail")).toMatchObject({ marked: 1, colors: ["orange"] })
  // A marked message that shows, and a mark for a message that is not in the list.
  const showing = windowItems(days, 13, 9, { msg_14: "red", msg_gone: "blue" })
  expect(hides(showing, "head")).toMatchObject({ marked: 0, colors: [] })
  expect(hides(showing, "tail")).toMatchObject({ marked: 0, colors: [] })
})

test("a list with days that fits is returned as it is", () => {
  const days = withDays(session(9), dayOf)
  expect(windowItems(days, 4, 9)).toBe(days)
  // With five seconds to a day there is a day before message 5, and it takes no slot.
  const split = withDays(session(9), (created) => Math.floor(created / 5000))
  expect(show(split)).toBe("1 2 3 4 ┄ 5 6 7 8 9")
  expect(windowItems(split, 4, 9)).toBe(split)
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

/** Presses the gap `id` again and again, as long as it is there: what shows after each press. */
const pages = (count: number, slots: number, id: Gap["id"], from: number) => {
  const items = session(count)
  let entries = windowItems(items, from, slots)
  const seen: string[] = []
  for (let press = 0; press < count; press++) {
    const gap = entries.find((entry): entry is Gap => entry.kind === "gap" && entry.id === id)
    if (!gap) break
    entries = windowItems(items, clampFocus(count, slots, gap.target, true), slots, undefined, true)
    seen.push(show(entries))
  }
  return seen
}

test("while paging each gap keeps its place, left empty when it has nothing more to show", () => {
  expect(pages(30, 9, "head", 29)).toEqual(["1 … 19 20 21 22 23 … 30", "1 … 14 15 16 17 18 … 30", "1 … 9 10 11 12 13 … 30", "1 … 4 5 6 7 8 … 30", "1 _ 2 3 4 5 6 … 30"])
  expect(pages(30, 9, "tail", 0)).toEqual(["1 … 8 9 10 11 12 … 30", "1 … 13 14 15 16 17 … 30", "1 … 18 19 20 21 22 … 30", "1 … 23 24 25 26 27 … 30", "1 … 25 26 27 28 29 _ 30"])
  // Here the last gap hides one message only: it is not skipped.
  expect(pages(31, 9, "head", 30).slice(-2)).toEqual(["1 … 5 6 7 8 9 … 31", "1 _ 2 3 4 5 6 … 31"])
  expect(pages(29, 9, "head", 28).slice(-2)).toEqual(["1 … 3 4 5 6 7 … 29", "1 _ 2 3 4 5 6 … 29"])
})

test("paging shows every message, and never moves a gap", () => {
  for (const slots of [5, 6, 7, 8, 9])
    for (let count = slots + 1; count <= slots + 25; count++)
      for (const [id, from] of [["head", count - 1], ["tail", 0]] as const) {
        const where = `${count} messages, ${slots} slots, ${id}`
        const first = show(windowItems(session(count), from, slots))
        const seen = pages(count, slots, id, from)
        expect(seen.length, where).toBeGreaterThan(0)
        const numbers = new Set<number>()
        for (const page of [first, ...seen]) for (const each of page.split(" ")) if (Number(each)) numbers.add(Number(each))
        expect(numbers.size, where).toBe(count)
        for (const page of seen) {
          const row = page.split(" ")
          expect(row, where).toHaveLength(slots)
          expect(["…", "_"], where).toContain(row[1])
          expect(["…", "_"], where).toContain(row[slots - 2])
        }
        expect(seen.at(-1)!.split(" ")[id === "head" ? 1 : slots - 2], where).toBe("_")
      }
})
