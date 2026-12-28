// The hover texts of the strip. Words come from the app through `Texts`; the time of day from
// `now()`, never from the clock here.
import { formatDay, formatSpan, formatTime, type DateText } from "../dates"
import type { Day } from "../model/days"
import type { Item } from "../model/types"
import type { Gap } from "../model/window"

/** How the app writes things: its messages, its numbers, its dates, and what time it is. */
export interface Texts {
  /** Message `key`; with a number `args.count`, the plural form the language uses for it. */
  t(key: string, args?: Record<string, unknown>): string
  number(n: number): string
  date: DateText
  now(): number
}

export type Waypoint = Extract<Item, { kind: "waypoint" }>
type Compaction = Extract<Item, { kind: "compaction" }>

/** "#7 · 14:32 — first words", after the mark's name if it has one, and the attachments on a line of their own. A part with nothing to say is left out. */
export function squareHelp(x: Texts, item: Waypoint, name?: string): string {
  const head = [`#${x.number(item.number)}`, formatTime(x.date, item.created, x.now())].filter((part) => part !== "").join(" · ")
  const line = item.preview ? `${head} — ${item.preview}` : head
  return [...(name ? [name] : []), line, ...(item.files > 0 ? [x.t("preview.attachments", { count: item.files })] : [])].join("\n")
}

/** Which messages a gap hides and what goes unseen with them: the dates (in a session of several days), marks and compactions. */
export function gapHelp(x: Texts, gap: Gap, severalDays: boolean): string {
  const hides = gap.hides
  return [
    // While paging, a gap may hide one message only.
    gap.from === gap.to ? x.t("square.label", { number: x.number(gap.from) }) : x.t("gap.label", { from: x.number(gap.from), to: x.number(gap.to) }),
    severalDays ? formatSpan(x.date, hides.first, hides.last, x.now()) : "",
    hides.marked > 0 ? x.t("gap.marked", { count: hides.marked }) : "",
    hides.compactions > 0 ? x.t("gap.compactions", { count: hides.compactions }) : "",
  ]
    .filter((part) => part.trim() !== "")
    .join(" · ")
}

/** The day a day line starts: the app's word for it, or its date. */
export function dayHelp(x: Texts, day: Day): string {
  return formatDay(x.date, day.created, x.now())
}

export function compactionHelp(x: Texts, item: Compaction): string {
  if (item.status === "running") return x.t("compaction.running")
  return x.t(`compaction.${item.reason}`, { time: formatTime(x.date, item.created, x.now()) })
}
