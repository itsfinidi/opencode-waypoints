import { expect, test } from "vitest"
import { buildModel } from "../src/model/build"
import { MARK_COLORS, pruneMarks, setMark, visibleItems, type Marks } from "../src/model/marks"

const none: Marks = { version: 1, marks: {} }
const model = buildModel({
  users: [
    { id: "msg_1", created: 10, text: "one", files: 0 },
    { id: "msg_2", created: 30, text: "two", files: 0 },
  ],
  compactions: [{ id: "msg_c", created: 20, status: "completed", reason: "auto" }],
  pending: [{ id: "msg_3", delivery: "queue", text: "three" }],
  child: false,
})

test("there are five mark colours", () => {
  expect(MARK_COLORS).toEqual(["red", "orange", "green", "blue", "purple"])
})

test("setMark adds, changes and removes a mark without touching the original", () => {
  const added = setMark(none, "msg_1", "red")
  expect(added.marks).toEqual({ msg_1: "red" })
  expect(none.marks).toEqual({})
  const changed = setMark(added, "msg_1", "blue")
  expect(changed.marks).toEqual({ msg_1: "blue" })
  expect(setMark(changed, "msg_1", undefined).marks).toEqual({})
})

test("setMark returns the same object when nothing changes", () => {
  const marked = setMark(none, "msg_1", "red")
  expect(setMark(marked, "msg_1", "red")).toBe(marked)
  expect(setMark(marked, "msg_2", undefined)).toBe(marked)
})

test("pruneMarks removes only marks of messages that no longer exist", () => {
  const marks: Marks = { version: 1, marks: { msg_1: "red", msg_gone: "green" } }
  expect(pruneMarks(marks, new Set(["msg_1", "msg_2"])).marks).toEqual({ msg_1: "red" })
})

test("pruneMarks returns the same object when every marked message exists", () => {
  const marks: Marks = { version: 1, marks: { msg_1: "red" } }
  expect(pruneMarks(marks, new Set(["msg_1"]))).toBe(marks)
})

test("visibleItems shows everything unless only marked ones are asked for", () => {
  expect(visibleItems(model, none, false)).toBe(model.items)
})

test("visibleItems with only marked keeps marked waypoints and nothing else", () => {
  const marks = setMark(none, "msg_2", "purple")
  expect(visibleItems(model, marks, true)).toEqual([model.items.find((item) => item.id === "msg_2")])
})
