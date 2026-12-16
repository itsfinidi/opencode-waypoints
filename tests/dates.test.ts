import { expect, test, vi } from "vitest"
import { dayOf, formatDay, formatSpan, formatTime } from "../src/dates"

/** A timestamp from local fields, at noon unless told otherwise, so every test holds in any time zone. */
const at = (year: number, month: number, day: number, hour = 12, minute = 0) => new Date(year, month, day, hour, minute).getTime()

/** Wednesday, December 16, 2026, at noon. */
const now = at(2026, 11, 16)

test("midnight separates two days", () => {
  expect(dayOf(at(2026, 11, 15, 23, 59))).not.toBe(dayOf(at(2026, 11, 16, 0, 1)))
})

test("every day of 2026 is one day from its first minute to its last, and another than the next", () => {
  for (let day = 1; day <= 365; day++) {
    expect(dayOf(at(2026, 0, day, 0, 0)), `day ${day}`).toBe(dayOf(at(2026, 0, day, 23, 59)))
    expect(dayOf(at(2026, 0, day, 23, 59)), `day ${day}`).not.toBe(dayOf(at(2026, 0, day + 1, 0, 0)))
  }
})

test("the same day of the month in another month or year is another day", () => {
  expect(dayOf(at(2026, 11, 15))).not.toBe(dayOf(at(2026, 10, 15)))
  expect(dayOf(at(2026, 11, 15))).not.toBe(dayOf(at(2025, 11, 15)))
})

test("a time that is not a date is day 0, never NaN", () => {
  expect(dayOf(Number.NaN)).toBe(0)
  expect(dayOf(1e20)).toBe(0)
  expect(dayOf(Infinity)).toBe(0)
  expect(dayOf(at(2026, 11, 15))).not.toBe(0)
})

test("a day is its weekday, day and month", () => {
  expect(formatDay("en", at(2026, 11, 15), now)).toBe("Tuesday, Dec 15")
  expect(formatDay("es", at(2026, 11, 15), now)).toBe("martes, 15 dic")
})

test("a day of another year says the year", () => {
  expect(formatDay("en", at(2025, 11, 31), now)).toContain("2025")
  expect(formatDay("en", at(2026, 11, 15), now)).not.toContain("2026")
})

test("a span names both ends, and only one when they are the same day", () => {
  expect(formatSpan("en", at(2026, 11, 15), at(2026, 11, 16), now)).toMatch(/^Dec 15\s–\s16$/)
  expect(formatSpan("en", at(2026, 11, 15, 9), at(2026, 11, 15, 21), now)).toBe("Dec 15")
})

test("a span with an end in another year says the year of both", () => {
  const span = formatSpan("en", at(2025, 11, 31), at(2026, 11, 16), now)
  expect(span).toContain("2025")
  expect(span).toContain("2026")
  expect(formatSpan("en", at(2025, 11, 31, 9), at(2025, 11, 31, 21), now)).toContain("2025")
  expect(formatSpan("en", at(2026, 11, 15), at(2026, 11, 16), now)).not.toContain("2026")
})

test("a span given backwards reads forwards", () => {
  expect(formatSpan("en", at(2026, 11, 16), at(2026, 11, 15), now)).toMatch(/^Dec 15\s–\s16$/)
})

test("a time of today is only the hour and the minute", () => {
  const time = formatTime("en", at(2026, 11, 16, 9, 5), now)
  expect(time).toContain("09:05")
  expect(time).not.toContain("Dec")
})

test("a time of another day says the day, and of another year the year too", () => {
  const yesterday = formatTime("en", at(2026, 11, 15, 9, 5), now)
  expect(yesterday).toContain("Dec 15")
  expect(yesterday).toContain("09:05")
  expect(yesterday).not.toContain("2026")
  const lastYear = formatTime("en", at(2025, 11, 31, 9, 5), now)
  expect(lastYear).toContain("Dec 31")
  expect(lastYear).toContain("2025")
  expect(lastYear).toContain("09:05")
})

test("now is the clock's when it is not given", () => {
  vi.useFakeTimers({ now })
  try {
    expect(formatTime("en", at(2026, 11, 16, 9, 5))).not.toContain("Dec")
    expect(formatTime("en", at(2026, 11, 15, 9, 5))).toContain("Dec 15")
    expect(formatDay("en", at(2026, 11, 15))).toBe("Tuesday, Dec 15")
    expect(formatSpan("en", at(2026, 11, 15), at(2026, 11, 15))).toBe("Dec 15")
    vi.setSystemTime(at(2027, 0, 2))
    expect(formatTime("en", at(2026, 11, 16, 9, 5))).toContain("Dec 16")
    expect(formatTime("en", at(2026, 11, 16, 9, 5))).toContain("2026")
    expect(formatDay("en", at(2026, 11, 15))).toContain("2026")
    expect(formatSpan("en", at(2026, 11, 15), at(2026, 11, 15))).toContain("2026")
  } finally {
    vi.useRealTimers()
  }
})

test("a date that cannot be formatted gives an empty text", () => {
  expect(formatDay("en", 1e20, now)).toBe("")
  expect(formatSpan("en", 1e20, 0, now)).toBe("")
  expect(formatSpan("en", 0, 1e20, now)).toBe("")
  expect(formatSpan("en", Number.NaN, Number.NaN, now)).toBe("")
  expect(formatTime("en", Number.NaN, now)).toBe("")
})

test("a clock that is not a date never empties a text nor throws", () => {
  expect(formatDay("en", at(2026, 11, 15), Number.NaN)).toContain("Dec 15")
  expect(formatSpan("en", at(2026, 11, 15), at(2026, 11, 16), Number.NaN)).toContain("Dec 15")
  expect(formatTime("en", at(2026, 11, 15, 9, 5), Number.NaN)).toContain("Dec 15")
})

test("a locale Intl rejects, or none, falls back to the default one", () => {
  const day = at(2026, 11, 15)
  expect(formatDay("not a locale", day, now)).not.toBe("")
  expect(formatDay("not a locale", day, now)).toBe(formatDay(undefined, day, now))
  expect(formatSpan("not a locale", day, now, now)).toBe(formatSpan(undefined, day, now, now))
  expect(formatSpan(undefined, day, now, now)).not.toBe("")
  expect(formatTime("not a locale", day, now)).toBe(formatTime(undefined, day, now))
  expect(formatTime(undefined, day, now)).not.toBe("")
})

test("nothing throws, whatever it is given", () => {
  const thrower = {
    valueOf: () => {
      throw new Error("no")
    },
  }
  const hostile = [undefined, null, "yesterday", 1n, Symbol("time"), {}, thrower] as unknown as number[]
  for (const value of hostile) {
    expect(dayOf(value)).not.toBeNaN()
    expect(typeof formatTime("en", value, now)).toBe("string")
    expect(typeof formatDay("en", value, now)).toBe("string")
    expect(typeof formatSpan("en", value, now, now)).toBe("string")
    expect(typeof formatSpan("en", now, value, now)).toBe("string")
    expect(typeof formatDay("en", now, value)).toBe("string")
    expect(typeof formatDay(value as unknown as string, now, now)).toBe("string")
  }
})
