import { expect, test } from "vitest"
import { cleanName, dropNames, EMPTY_NAMES, keepNames, NAME_MAX, namesOf, readNames, withName } from "../src/model/names"

const HERE = "local/ses_1"
const THERE = "plugin:two/ses_1"

test("a name is one line without the space around it", () => {
  expect(cleanName("  Decision:\n\n use\tSQLite \r\n")).toBe("Decision: use SQLite")
  expect(cleanName("a\u0000b\u007fc")).toBe("a b c")
  expect(cleanName(" \n\t ")).toBe("")
})

test("a name keeps at most 60 characters and never half of one", () => {
  expect(NAME_MAX).toBe(60)
  expect(cleanName("x".repeat(60))).toBe("x".repeat(60))
  expect(cleanName("x".repeat(61))).toBe("x".repeat(60))
  // The family is one character of five code points: it stays out whole when it does not fit.
  expect(cleanName(`${"x".repeat(58)}👨‍👩‍👧`)).toBe("x".repeat(58))
  // Cleaning what was cleaned changes nothing.
  expect(cleanName(cleanName(`${"word ".repeat(30)}`))).toBe(cleanName("word ".repeat(30)))
})

test("a name is kept for its session and message, and an empty one removes it", () => {
  const one = withName(EMPTY_NAMES, HERE, "msg_1", "Decision")
  expect(namesOf(one, HERE)).toEqual({ msg_1: "Decision" })
  expect(namesOf(one, THERE)).toEqual({})
  expect(withName(one, HERE, "msg_1", "Decision")).toBe(one)
  expect(withName(one, HERE, "msg_2", undefined)).toBe(one)
  const two = withName(one, HERE, "msg_2", "  Other\n")
  expect(namesOf(two, HERE)).toEqual({ msg_1: "Decision", msg_2: "Other" })
  expect(withName(one, HERE, "msg_1", " ").sessions).toEqual({})
  expect(EMPTY_NAMES.sessions).toEqual({})
})

test("names of messages that are gone go, and the same book comes back when none did", () => {
  const book = withName(withName(withName(EMPTY_NAMES, HERE, "msg_1", "One"), HERE, "msg_2", "Two"), THERE, "msg_1", "Far")
  expect(keepNames(book, HERE, new Set(["msg_1", "msg_2"]))).toBe(book)
  expect(keepNames(book, HERE, new Set(["msg_2"])).sessions).toEqual({ [HERE]: { msg_2: "Two" }, [THERE]: { msg_1: "Far" } })
  expect(dropNames(book, HERE).sessions).toEqual({ [THERE]: { msg_1: "Far" } })
  expect(dropNames(book, "local/none")).toBe(book)
})

test("a stored value keeps only well-formed names", () => {
  for (const odd of [undefined, null, 3, [], {}, { sessions: [] }]) expect(readNames(odd)).toBe(EMPTY_NAMES)
  expect(
    readNames({ version: 1, sessions: { [HERE]: { msg_1: "One", "bad id!": "x", msg_2: 4, msg_3: "  ", msg_4: " a\nb " }, nokey: { msg_1: "x" }, [THERE]: "x" } }).sessions,
  ).toEqual({ [HERE]: { msg_1: "One", msg_4: "a b" } })
})
