import { expect, test } from "vitest"
import { formatDay, formatTime } from "../src/dates"
import { messages } from "../src/i18n"
import { createTexts } from "../src/tui/texts"

/** A timestamp from local fields, so every test holds in any time zone. */
const at = (year: number, month: number, day: number, hour = 12, minute = 0) => new Date(year, month, day, hour, minute).getTime()

/** Monday, December 21, 2026, at six in the evening. */
const NOW = at(2026, 11, 21, 18)
const now = () => NOW

test("the grid's title counts with the number given", () => {
  expect(createTexts("en", now).t("tui.count", { count: 230 })).toBe("Waypoints · 230")
  expect(createTexts("en", now).t("tui.count", { count: 1234 })).toBe("Waypoints · 1,234")
})

test("a count picks the plural form the language uses", () => {
  const en = createTexts("en", now)
  expect(en.t("preview.attachments", { count: 1 })).toBe("1 attachment")
  expect(en.t("preview.attachments", { count: 2 })).toBe("2 attachments")
  expect(createTexts("es", now).t("preview.attachments", { count: 1 })).toBe("1 adjunto")
  expect(createTexts("es", now).t("preview.attachments", { count: 3 })).toBe("3 adjuntos")
  expect(createTexts("ja", now).t("preview.attachments", { count: 1 })).toBe("添付ファイル 1 件")
})

test("a plural form the language lacks falls to its other form, not to English", () => {
  // French says "many" for a million; the dictionary has only one and other.
  expect(createTexts("fr", now).t("preview.attachments", { count: 1_000_000 })).toBe(`${createTexts("fr", now).number(1_000_000)} pièces jointes`)
})

test("a key missing in the language falls back to English, and an unknown key is itself", () => {
  const dictionaries = { en: { hello: "Hello {{name}}", "files.one": "{{count}} file", "files.other": "{{count}} files" }, es: {} }
  const es = createTexts("es", now, dictionaries)
  expect(es.t("hello", { name: "Ana" })).toBe("Hello Ana")
  expect(es.t("files", { count: 1 })).toBe("1 file")
  expect(es.t("nothing.here")).toBe("nothing.here")
})

test("the terminal's texts not yet translated read in English", () => {
  expect(createTexts("es", now).t("tui.title")).toBe("Waypoints")
  expect(createTexts("es", now).t("mark.remove")).toBe(messages.es["mark.remove"])
})

test("names are put in their place; a name not given stays as it is", () => {
  const en = createTexts("en", now)
  expect(en.t("tui.jump.unknown", { number: 12 })).toBe("There is no message 12.")
  expect(en.t("gap.label", { from: "3" })).toBe("Show messages 3 to {{to}}")
  expect(en.t("tui.diagnose.missing", { what: "message.list" })).toBe("This terminal lacks message.list. Waypoints needs OpenCode 2.6.6 or later.")
})

test("numbers are written the language's way", () => {
  expect(createTexts("en", now).number(1234567)).toBe("1,234,567")
  expect(createTexts("de", now).number(1234567)).toBe("1.234.567")
  expect(createTexts("br", now).number(1234567)).toBe("1.234.567")
})

test("the time of a message sent today is hours and minutes", () => {
  const es = createTexts("es", now)
  expect(formatTime(es.date, at(2026, 11, 21, 14, 32), es.now())).toBe("14:32")
  expect(formatTime(es.date, at(2026, 11, 21, 9, 5), es.now())).toMatch(/^\d{1,2}:05$/)
})

test("another day adds the day and month, another year the year", () => {
  const en = createTexts("en", now)
  const sameYear = formatTime(en.date, at(2026, 2, 3, 14, 32), NOW)
  expect(sameYear).toContain("Mar")
  expect(sameYear).toContain("3")
  expect(sameYear).not.toContain("2026")
  expect(formatTime(en.date, at(2025, 2, 3, 14, 32), NOW)).toContain("2025")
  expect(en.date.date(at(2026, 2, 3), "monthDay")).toBe("Mar 3")
  expect(en.date.date(at(2025, 2, 3), "monthDayYear")).toBe("Mar 3, 2025")
})

test("today, yesterday and tomorrow have words; other days do not", () => {
  const en = createTexts("en", now)
  expect(en.date.relativeDay(0)).toBe("today")
  expect(en.date.relativeDay(-1)).toBe("yesterday")
  expect(en.date.relativeDay(1)).toBe("tomorrow")
  expect(en.date.relativeDay(5)).toBeNull()
  expect(en.date.relativeDay(-2)).toBeNull()
  expect(en.date.relativeDay(0.5)).toBeNull()
  expect(createTexts("es", now).date.relativeDay(-1)).toBe("ayer")
  expect(formatDay(en.date, at(2026, 11, 20), NOW)).toBe("yesterday")
})

test("now is the clock it was given", () => {
  expect(createTexts("en", () => 42).now()).toBe(42)
})

test("a language Intl does not know falls back to English and plain digits; nothing throws", () => {
  const odd = createTexts("not a locale!" as never, now)
  expect(odd.number(1234)).toMatch(/^1,?234$/)
  expect(odd.date.relativeDay(0)).toBe("today")
  expect(odd.date.date(at(2026, 2, 3), "monthDay")).toBe("Mar 3")
  expect(odd.t("tui.title")).toBe("Waypoints")
  expect(odd.t("preview.attachments", { count: 2 })).toBe("2 attachments")
})

test("a time that is not a date gives an empty text, not an error", () => {
  const en = createTexts("en", now)
  expect(() => en.date.date(Number.NaN, "time")).not.toThrow()
  expect(en.date.date(Number.NaN, "time")).toBe("")
  expect(en.number(Number.NaN)).toBe("NaN")
})
