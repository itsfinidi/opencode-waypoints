import { expect, test } from "vitest"
import { buildModel } from "../src/model/build"
import {
  dropSession,
  EMPTY_BOOK,
  MARK_COLORS,
  markKey,
  marksOf,
  pruneMarks,
  readBook,
  setMark,
  visibleItems,
  withMarks,
  type MarkBook,
  type Marks,
} from "../src/model/marks"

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

test("pruneMarks keeps every mark when the list is empty: an empty answer proves nothing", () => {
  const marks = setMark(none, "msg_1", "red")
  expect(pruneMarks(marks, new Set())).toBe(marks)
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

test("readBook keeps good entries of a damaged value", () => {
  expect(readBook(undefined)).toEqual(EMPTY_BOOK)
  expect(readBook("x")).toEqual(EMPTY_BOOK)
  expect(readBook({ version: 1, sessions: [] })).toEqual(EMPTY_BOOK)
  const damaged = {
    version: 1,
    sessions: {
      "local/ses_1": { msg_1: "red", msg_2: "pink", "bad id": "green", msg_3: 7 },
      "local/ses_2": { msg_9: "teal" },
      "local/ses_3": "red",
      noslash: { msg_1: "blue" },
      "acme:remote/ses_1": { msg_4: "purple" },
    },
  }
  expect(readBook(damaged)).toEqual({
    version: 1,
    sessions: { "local/ses_1": { msg_1: "red" }, "acme:remote/ses_1": { msg_4: "purple" } },
  })
})

test("withMarks removes an empty session", () => {
  const key = markKey("local", "ses_1")
  const book = withMarks(EMPTY_BOOK, key, setMark(none, "msg_1", "red"))
  expect(book.sessions).toEqual({ [key]: { msg_1: "red" } })
  const emptied = withMarks(book, key, setMark(marksOf(book, key), "msg_1", undefined))
  expect(emptied.sessions).toEqual({})
  expect(key in emptied.sessions).toBe(false)
  expect(book.sessions).toEqual({ [key]: { msg_1: "red" } })
})

test("withMarks returns the same book when nothing changes", () => {
  const key = markKey("local", "ses_1")
  expect(withMarks(EMPTY_BOOK, key, none)).toBe(EMPTY_BOOK)
  const book = withMarks(EMPTY_BOOK, key, setMark(none, "msg_1", "red"))
  expect(withMarks(book, key, marksOf(book, key))).toBe(book)
  expect(withMarks(book, key, { version: 1, marks: { msg_1: "red" } })).toBe(book)
  expect(withMarks(book, key, setMark(marksOf(book, key), "msg_1", "red"))).toBe(book)
  expect(dropSession(book, markKey("local", "ses_other"))).toBe(book)
})

test("two sessions with the same id on two servers stay apart", () => {
  const here = markKey("local", "ses_1")
  const there = markKey("acme:remote", "ses_1")
  expect(here).toBe("local/ses_1")
  expect(there).toBe("acme:remote/ses_1")
  let book = withMarks(EMPTY_BOOK, here, setMark(none, "msg_1", "red"))
  book = withMarks(book, there, setMark(none, "msg_1", "blue"))
  expect(marksOf(book, here).marks).toEqual({ msg_1: "red" })
  expect(marksOf(book, there).marks).toEqual({ msg_1: "blue" })
  const dropped = dropSession(book, there)
  expect(marksOf(dropped, there).marks).toEqual({})
  expect(marksOf(dropped, here).marks).toEqual({ msg_1: "red" })
  expect(marksOf(book, there).marks).toEqual({ msg_1: "blue" })
})

test("markKey refuses an empty server", () => {
  expect(markKey("local", "ses_1")).toBe("local/ses_1")
  expect(() => markKey("", "ses_1")).toThrow(/server/)
  expect(() => markKey("local", "")).toThrow(/session/)
})

test("a book of 5000 marks round-trips through JSON", () => {
  let book: MarkBook = EMPTY_BOOK
  for (let s = 0; s < 50; s++) {
    let marks = none
    for (let m = 0; m < 100; m++) marks = setMark(marks, `msg_${s}_${m}`, MARK_COLORS[(s + m) % MARK_COLORS.length])
    book = withMarks(book, markKey(s % 2 ? "local" : "acme:remote", `ses_${s}`), marks)
  }
  const count = Object.values(book.sessions).reduce((n, marks) => n + Object.keys(marks).length, 0)
  expect(count).toBe(5000)
  expect(readBook(JSON.parse(JSON.stringify(book)))).toEqual(book)
})
