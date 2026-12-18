import { expect, test } from "vitest"
import { buildModel } from "../src/model/build"
import { withDays, type Row } from "../src/model/days"
import type { CompactionInput, PendingInput } from "../src/model/types"

/** A session with `count` messages, number n created at n × 1000. */
const session = (count: number, compactions: readonly CompactionInput[] = [], pending: readonly PendingInput[] = []) =>
  buildModel({
    users: Array.from({ length: count }, (_, index) => ({ id: `msg_${index + 1}`, created: (index + 1) * 1000, text: `message ${index + 1}`, files: 0 })),
    compactions,
    pending,
    child: false,
  }).items

/** A session with one message at each of `times`, in that order. */
const at = (times: readonly number[], compactions: readonly CompactionInput[] = []) =>
  buildModel({
    users: times.map((created, index) => ({ id: `msg_${index + 1}`, created, text: `message ${index + 1}`, files: 0 })),
    compactions,
    pending: [],
    child: false,
  }).items

/** Ten seconds make a day: messages 1 to 9 of `session` share one, 10 to 19 the next. */
const dayOf = (created: number) => Math.floor(created / 10_000)

const show = (rows: readonly Row[]) =>
  rows.map((row) => (row.kind === "waypoint" ? String(row.number) : row.kind === "day" ? "┄" : row.kind === "compaction" ? "═" : "?")).join(" ")
const days = (rows: readonly Row[]) => rows.filter((row) => row.kind === "day")

test("a list within one day is returned as it is", () => {
  const items = session(9)
  expect(withDays(items, dayOf)).toBe(items)
})

test("a day starts before the first message of each new day", () => {
  const rows = withDays(session(21), dayOf)
  expect(show(rows)).toBe("1 2 3 4 5 6 7 8 9 ┄ 10 11 12 13 14 15 16 17 18 19 ┄ 20 21")
  expect(days(rows)).toEqual([
    { kind: "day", id: "msg_10", created: 10_000 },
    { kind: "day", id: "msg_20", created: 20_000 },
  ])
})

test("a compaction still on the old day stays before the day", () => {
  const items = session(21, [{ id: "msg_c", created: 9_500, status: "completed", reason: "auto" }])
  expect(show(withDays(items, dayOf))).toBe("1 2 3 4 5 6 7 8 9 ═ ┄ 10 11 12 13 14 15 16 17 18 19 ┄ 20 21")
})

test("a compaction already on the new day comes after the day", () => {
  const items = at([9_000, 11_000], [{ id: "msg_c", created: 10_500, status: "completed", reason: "auto" }])
  const rows = withDays(items, dayOf)
  expect(show(rows)).toBe("1 ┄ ═ 2")
  expect(days(rows)).toEqual([{ kind: "day", id: "msg_2", created: 11_000 }])
})

test("with compactions on both days the day goes between them", () => {
  const items = at(
    [9_000, 11_000],
    [
      { id: "msg_c1", created: 9_500, status: "completed", reason: "auto" },
      { id: "msg_c2", created: 10_500, status: "completed", reason: "manual" },
      { id: "msg_c3", created: 10_700, status: "completed", reason: "auto" },
    ],
  )
  expect(show(withDays(items, dayOf))).toBe("1 ═ ┄ ═ ═ 2")
})

test("times that go backwards give a day at each change, each with its own id", () => {
  const rows = withDays(at([1_000, 25_000, 12_000, 13_000]), dayOf)
  expect(show(rows)).toBe("1 ┄ 2 ┄ 3 4")
  const ids = rows.map((row) => `${row.kind}:${row.id}`)
  expect(new Set(ids).size).toBe(ids.length)
  expect(days(rows).map((day) => day.id)).toEqual(["msg_2", "msg_3"])
})

test("messages left out do not hide the days between the ones that stay", () => {
  const marked = session(30).filter((item) => item.kind === "waypoint" && [3, 12, 25].includes(item.number))
  expect(show(withDays(marked, dayOf))).toBe("3 ┄ 12 ┄ 25")
})

test("no day starts before a trailing compaction or a pending prompt", () => {
  const items = session(12, [{ id: "msg_c", created: 30_000, status: "running", reason: "auto" }], [{ id: "msg_p", delivery: "queue", text: "later" }])
  expect(show(withDays(items, dayOf))).toBe("1 2 3 4 5 6 7 8 9 ┄ 10 11 12 ═ ?")
})

test("an empty list and a single message are returned as they are", () => {
  const none = session(0)
  expect(withDays(none, dayOf)).toBe(none)
  const one = session(1)
  expect(withDays(one, dayOf)).toBe(one)
})
