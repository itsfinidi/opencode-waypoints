// The one place that turns a time into a day or into a text. A day is read from the local
// calendar, never counted in milliseconds: the day a clock changes is 23 or 25 hours long.
// The words come from the app through a `DateText`; the engine has no date formatter of its own.
// Nothing here throws: a time that is not a date is day 0 and formats as "".

/** How the app writes a time: its date styles, and its words for a day near today. */
export interface DateText {
  date(ms: number, style: "time" | "monthDay" | "monthDayYear" | "monthDayTime" | "monthDayYearTime"): string
  /** "today", "yesterday" and so on for `days` from today, or null when the app has no word for it. */
  relativeDay(days: number): string | null
}

const DAY_MS = 86_400_000

/** The local calendar day of a timestamp, from the year, month and day of the month. 0 when it is not a date. */
export function dayOf(created: number): number {
  try {
    const date = new Date(created)
    const day = date.getFullYear() * 10_000 + (date.getMonth() + 1) * 100 + date.getDate()
    return Number.isNaN(day) ? 0 : day
  } catch {
    return 0
  }
}

/** Whole local calendar days from `from` to `to`, negative when `to` is earlier. NaN when either is not a date. */
export function daysBetween(from: number, to: number): number {
  try {
    // Local midnights differ by 23 or 25 hours across a clock change; rounding absorbs the hour.
    return Math.round((midnight(to) - midnight(from)) / DAY_MS)
  } catch {
    return Number.NaN
  }
}

/** Today: the time. Another day: day, month and time. Another year: the year too. */
export function formatTime(text: DateText, created: number, now: number): string {
  return attempt(() => {
    if (!isDate(created)) return ""
    const style = dayOf(created) === dayOf(now) ? "time" : sameYear(created, now) ? "monthDayTime" : "monthDayYearTime"
    return text.date(created, style)
  })
}

/** The app's word for the day ("today", "yesterday") when it has one, else day and month, and the year when it is not this one. */
export function formatDay(text: DateText, created: number, now: number): string {
  return attempt(() => {
    if (!isDate(created)) return ""
    const days = daysBetween(now, created)
    const word = Number.isNaN(days) ? null : text.relativeDay(days)
    if (typeof word === "string" && word !== "") return word
    return text.date(created, sameYear(created, now) ? "monthDay" : "monthDayYear")
  })
}

/**
 * Day and month of both ends, "<start> – <end>", or one date when they are the same day;
 * the year when either end is not in this one. The ends may come in either order.
 */
export function formatSpan(text: DateText, from: number, to: number, now: number): string {
  return attempt(() => {
    if (!isDate(from) || !isDate(to)) return ""
    const start = Math.min(from, to)
    const end = Math.max(from, to)
    const style = sameYear(start, now) && sameYear(end, now) ? "monthDay" : "monthDayYear"
    const first = text.date(start, style)
    if (dayOf(start) === dayOf(end)) return first
    const last = text.date(end, style)
    return typeof first === "string" && typeof last === "string" ? `${first} – ${last}` : ""
  })
}

/** Whether `time` is a number that is a date. */
const isDate = (time: number) => typeof time === "number" && !Number.isNaN(new Date(time).getTime())

/** The local midnight starting the day of `time`. */
const midnight = (time: number) => {
  const date = new Date(time)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** Whether both times fall in the same local year; never when either is not a date. */
const sameYear = (left: number, right: number) => {
  const year = new Date(left).getFullYear()
  return !Number.isNaN(year) && year === new Date(right).getFullYear()
}

/** `text`, or "" when it throws or gives something other than a text. */
const attempt = (text: () => string) => {
  try {
    const result = text()
    return typeof result === "string" ? result : ""
  } catch {
    return ""
  }
}
