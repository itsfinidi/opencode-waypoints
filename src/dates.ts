// The one place that turns a time into a day or into a text. A day is read from the local
// calendar, never counted in milliseconds: the day a clock changes is 23 or 25 hours long.
// Nothing here throws: a time that is not a date is day 0 and formats as "".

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

/** Today: hour and minute. Another day: day, short month, hour, minute. Another year: the year too. */
export function formatTime(locale: string | undefined, created: number, now = Date.now()): string {
  return attempt(() => {
    const time: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" }
    const options = dayOf(created) === dayOf(now) ? time : { ...time, ...date(yearOf(created) !== yearOf(now)) }
    return formatter(locale, options).format(created)
  })
}

/** Long weekday, day and short month; the year too when it is not this one. */
export function formatDay(locale: string | undefined, created: number, now = Date.now()): string {
  return attempt(() => formatter(locale, { weekday: "long", ...date(yearOf(created) !== yearOf(now)) }).format(created))
}

/**
 * Day and short month of both ends with `formatRange` (one date when they are the same day);
 * the year when either end is not in this one. The ends may come in either order.
 */
export function formatSpan(locale: string | undefined, from: number, to: number, now = Date.now()): string {
  return attempt(() => {
    const start = Math.min(from, to)
    const end = Math.max(from, to)
    const dates = formatter(locale, date(yearOf(start) !== yearOf(now) || yearOf(end) !== yearOf(now)))
    return dayOf(start) === dayOf(end) ? dates.format(start) : dates.formatRange(start, end)
  })
}

/** Day and short month, with the year when asked. */
const date = (year: boolean): Intl.DateTimeFormatOptions => ({ day: "numeric", month: "short", year: year ? "numeric" : undefined })

const yearOf = (time: number) => new Date(time).getFullYear()

/** A formatter in `locale`, or in the default locale when `Intl` rejects that one. */
const formatter = (locale: string | undefined, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, options)
  } catch {
    return new Intl.DateTimeFormat(undefined, options)
  }
}

/** `text`, or "" when it throws: `Intl` throws on a time that is not a date. */
const attempt = (text: () => string) => {
  try {
    return text()
  } catch {
    return ""
  }
}
