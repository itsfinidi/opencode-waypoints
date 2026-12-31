import { expect, test } from "vitest"
import { preview } from "../src/model/build"
import { cleanName } from "../src/model/names"
import { visible } from "../src/model/plain"

const SCOTLAND = "\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}"

test("what shows nothing or turns the text around is left out", () => {
  expect(visible("a\u001b[31mb\u202ec\u2066d\u200be\u{E0041}f\u009bg\u2060h")).toBe("a[31mbcdefgh")
})

test("lines, joiners, right-to-left marks and flags stay", () => {
  for (const text of ["one\n\ttwo\r\n", "👩\u200d💻", "می\u200cخواهم", "\u200fשלום", SCOTLAND, "👍🏽 ❤️"]) expect(visible(text)).toBe(text)
})

test("a line break of a word processor keeps the words apart", () => {
  expect(preview("one\vtwo\fthree\u0085four")).toBe("one two three four")
  expect(cleanName("one\vtwo\u0085three")).toBe("one two three")
  expect(visible("one\vtwo\fthree\u0085four")).toBe("one\ntwo\nthree\nfour")
})

test("tags after a whole flag are left out", () => {
  expect(visible(`${SCOTLAND}\u{E0041}\u{E0042}`)).toBe(SCOTLAND)
})

test("a preview and a name have none of it", () => {
  const text = "Use\u202e the\u200b \u001bcache\u{E0041}"
  expect(preview(text)).toBe("Use the cache")
  expect(cleanName(text)).toBe("Use the cache")
})

test("the preview's limit counts only what is kept", () => {
  expect(preview(`${"\u200b".repeat(50)}abc`, 3)).toBe("abc")
})

test("a name made only of invisible characters is empty", () => {
  expect(cleanName("\u200b\u202e\u{E0041}")).toBe("")
})
