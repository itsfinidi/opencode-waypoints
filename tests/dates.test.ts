import { readdirSync, readFileSync } from "node:fs"
import { afterEach, expect, test, vi } from "vitest"
import { dayOf, daysBetween, formatDay, formatSpan, formatTime, type DateText } from "../src/dates"

/** A timestamp from local fields, at noon unless told otherwise, so every test holds in any time zone. */
const at = (year: number, month: number, day: number, hour = 12, minute = 0) => new Date(year, month, day, hour, minute).getTime()

/** Wednesday, December 16, 2026, at noon. */
const now = at(2026, 11, 16)

/** Says which style it was asked for and the time; knows only today and yesterday. */
const text: DateText = {
  date: (ms, style) => `${style}:${ms}`,
  relativeDay: (days) => (days === 0 ? "today" : days === -1 ? "yesterday" : null),
}

const throwing: DateText = {
  date: () => {
    throw new Error("no")
  },
  relativeDay: () => {
    throw new Error("no")
  },
}

afterEach(() => {
  vi.unstubAllEnvs()
})

test("model has no Intl", () => {
  const folder = new URL("../src/model/", import.meta.url)
  const model = readdirSync(folder).filter((name) => name.endsWith(".ts")).map((name) => new URL(name, folder))
  for (const file of [...model, new URL("../src/dates.ts", import.meta.url)]) expect(readFileSync(file, "utf8"), file.pathname).not.toContain("Intl")
})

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

test("daysBetween counts local calendar days, forwards and backwards", () => {
  expect(daysBetween(now, at(2026, 11, 16, 0, 1))).toBe(0)
  expect(daysBetween(now, at(2026, 11, 15, 23, 59))).toBe(-1)
  expect(daysBetween(at(2026, 11, 15, 23, 59), now)).toBe(1)
  expect(daysBetween(at(2025, 11, 31), at(2026, 0, 1))).toBe(1)
  expect(daysBetween(at(2026, 0, 1), at(2026, 11, 31))).toBe(364)
})

test("daysBetween of two local noons a day apart is 1 across a clock change", () => {
  vi.stubEnv("TZ", "Europe/Madrid")
  // The zone took effect: March 29, 2026 starts summer time in Madrid, a 23-hour day.
  expect(new Date(2026, 2, 29, 12).getTime() - new Date(2026, 2, 28, 12).getTime()).toBe(23 * 3_600_000)
  expect(daysBetween(new Date(2026, 2, 28, 12).getTime(), new Date(2026, 2, 29, 12).getTime())).toBe(1)
  expect(daysBetween(new Date(2026, 2, 29, 0, 30).getTime(), new Date(2026, 2, 29, 23, 30).getTime())).toBe(0)
  // October 25, 2026 ends it: a 25-hour day.
  expect(daysBetween(new Date(2026, 9, 25, 12).getTime(), new Date(2026, 9, 26, 12).getTime())).toBe(1)
  expect(daysBetween(new Date(2026, 9, 25, 0, 30).getTime(), new Date(2026, 9, 25, 23, 30).getTime())).toBe(0)
})

test("daysBetween of a time that is not a date is not a number", () => {
  expect(daysBetween(Number.NaN, now)).toBeNaN()
  expect(daysBetween(now, 1e20)).toBeNaN()
})

test("a time of today is only the time", () => {
  const time = at(2026, 11, 16, 9, 5)
  expect(formatTime(text, time, now)).toBe(`time:${time}`)
})

test("a time of another day this year says the day, and of another year the year too", () => {
  const yesterday = at(2026, 11, 15, 9, 5)
  expect(formatTime(text, yesterday, now)).toBe(`monthDayTime:${yesterday}`)
  const lastYear = at(2025, 11, 31, 9, 5)
  expect(formatTime(text, lastYear, now)).toBe(`monthDayYearTime:${lastYear}`)
})

test("a day is today, yesterday, or its date", () => {
  expect(formatDay(text, at(2026, 11, 16, 0, 1), now)).toBe("today")
  expect(formatDay(text, at(2026, 11, 15, 23, 59), now)).toBe("yesterday")
  const twoDaysBack = at(2026, 11, 14)
  expect(formatDay(text, twoDaysBack, now)).toBe(`monthDay:${twoDaysBack}`)
  const lastYear = at(2025, 11, 31)
  expect(formatDay(text, lastYear, now)).toBe(`monthDayYear:${lastYear}`)
})

test("a span names both ends with an en dash, and only one when they are the same day", () => {
  const a = at(2026, 11, 15)
  const b = at(2026, 11, 16)
  expect(formatSpan(text, a, b, now)).toBe(`monthDay:${a} – monthDay:${b}`)
  expect(formatSpan(text, b, a, now)).toBe(formatSpan(text, a, b, now))
  const morning = at(2026, 11, 15, 9)
  expect(formatSpan(text, morning, at(2026, 11, 15, 21), now)).toBe(`monthDay:${morning}`)
})

test("a span with an end in another year says the year of both", () => {
  const a = at(2025, 11, 31)
  const b = at(2026, 11, 16)
  expect(formatSpan(text, a, b, now)).toBe(`monthDayYear:${a} – monthDayYear:${b}`)
  expect(formatSpan(text, b, a, now)).toBe(`monthDayYear:${a} – monthDayYear:${b}`)
  const morning = at(2025, 11, 31, 9)
  expect(formatSpan(text, morning, at(2025, 11, 31, 21), now)).toBe(`monthDayYear:${morning}`)
})

test("a clock that is not a date never empties a text nor throws", () => {
  const day = at(2026, 11, 15)
  expect(formatDay(text, day, Number.NaN)).toBe(`monthDayYear:${day}`)
  expect(formatSpan(text, day, day, Number.NaN)).toBe(`monthDayYear:${day}`)
  expect(formatTime(text, day, Number.NaN)).toBe(`monthDayYearTime:${day}`)
})

test("a date that is not a date gives an empty text", () => {
  expect(formatDay(text, 1e20, now)).toBe("")
  expect(formatSpan(text, 1e20, 0, now)).toBe("")
  expect(formatSpan(text, 0, 1e20, now)).toBe("")
  expect(formatSpan(text, Number.NaN, Number.NaN, now)).toBe("")
  expect(formatTime(text, Number.NaN, now)).toBe("")
})

test("a DateText that throws gives an empty text", () => {
  const day = at(2026, 11, 15)
  expect(formatTime(throwing, day, now)).toBe("")
  expect(formatTime(throwing, now, now)).toBe("")
  expect(formatDay(throwing, day, now)).toBe("")
  expect(formatDay(throwing, now, now)).toBe("")
  expect(formatSpan(throwing, day, now, now)).toBe("")
  expect(formatSpan(throwing, day, day, now)).toBe("")
})

test("a DateText that answers something other than a text gives an empty text or the date", () => {
  const odd = { date: () => undefined, relativeDay: () => 0 } as unknown as DateText
  expect(formatTime(odd, now, now)).toBe("")
  expect(formatSpan(odd, now, now, now)).toBe("")
  expect(formatDay({ ...text, relativeDay: () => 0 } as unknown as DateText, now, now)).toBe(`monthDay:${now}`)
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
    expect(typeof daysBetween(value, now)).toBe("number")
    expect(typeof daysBetween(now, value)).toBe("number")
    expect(typeof formatTime(text, value, now)).toBe("string")
    expect(typeof formatDay(text, value, now)).toBe("string")
    expect(typeof formatSpan(text, value, now, now)).toBe("string")
    expect(typeof formatSpan(text, now, value, now)).toBe("string")
    expect(typeof formatDay(text, now, value)).toBe("string")
    expect(typeof formatDay(value as unknown as DateText, now, now)).toBe("string")
  }
})
