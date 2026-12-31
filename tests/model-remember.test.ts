import { expect, test } from "vitest"
import { buildModel } from "../src/model/build"
import { find } from "../src/model/find"
import { excerpt, remembered, reminder } from "../src/model/remember"
import type { CompactionInput, UserInput } from "../src/model/types"

const user = (n: number, text = `Question ${n}`, files = 0): UserInput => ({ id: `msg_${n}`, created: n * 10, text, files })
const compaction = (n: number, at: number): CompactionInput => ({ id: `cmp_${n}`, created: at, status: "completed", reason: "auto" })
const model = buildModel({ users: [user(1), user(2, "", 1), user(3, "", 1), user(4), user(5, "Usa la CACHÉ de disco")], compactions: [compaction(1, 35), compaction(2, 45)], pending: [], child: false })
const marks = { version: 1 as const, marks: { msg_1: "red", msg_2: "red", msg_3: "blue", msg_4: "green", msg_5: "red" } as const }
const names = { msg_3: "The sketch", msg_4: "Decision" }
const numbers = (list: { number: number }[]) => list.map((item) => item.number)

test("the marked messages before a compaction, or all; one with neither text nor name is left out", () => {
  expect(remembered(model, marks, names, "cmp_1")).toEqual([{ id: "msg_1", number: 1 }, { id: "msg_3", number: 3, name: "The sketch" }])
  expect(numbers(remembered(model, marks, names, "cmp_2"))).toEqual([1, 3, 4])
  expect(numbers(remembered(model, marks, names))).toEqual([1, 3, 4, 5])
  expect(numbers(remembered(model, { version: 1, marks: { msg_5: "red" } }, names))).toEqual([5])
})

test("a compaction that is not there has nothing before it", () => {
  expect(remembered(model, marks, names, "cmp_9")).toEqual([])
})

test("an excerpt keeps the lines, drops what shows nothing and says when it is cut", () => {
  expect(excerpt("  one\n\n  two\u200b\u202e  ")).toEqual({ text: "one\n\n  two", cut: false })
  expect(excerpt("abcde", 5)).toEqual({ text: "abcde", cut: false })
  expect(excerpt("ab👍de", 3)).toEqual({ text: "ab👍…", cut: true })
})

test("the reminder has the number, the name and the text of each message", () => {
  expect(reminder("Keep in mind:", [{ number: 5, name: "Decision", text: "Use the cache\nplease" }, { number: 7, text: "And no network" }, { number: 9, name: "The sketch", text: "" }])).toBe(
    "Keep in mind:\n\n#5 · Decision\nUse the cache\nplease\n\n#7\nAnd no network\n\n#9 · The sketch",
  )
})

test("find takes every word, whatever its case or accents, newest first", () => {
  expect(numbers(find(model, "cache"))).toEqual([5])
  expect(numbers(find(model, " disco  USA "))).toEqual([5])
  expect(numbers(find(model, "question"))).toEqual([4, 1])
  expect(find(model, "question disco")).toEqual([])
  expect(find(model, "  ")).toEqual([])
})
