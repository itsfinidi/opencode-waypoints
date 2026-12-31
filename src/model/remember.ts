// Which marked messages the agent can be reminded of, and the text that does it.
import { cutsCleanly } from "./build"
import type { Marks } from "./marks"
import { visible } from "./plain"
import type { MessageID, Model } from "./types"

/** The most messages one reminder has: the last ones. */
export const REMEMBER_MAX = 20
/** The most of each message it has, in code points. */
export const REMEMBER_LENGTH = 2000

export interface Remembered {
  id: MessageID
  number: number
  name?: string
}

/**
 * The marked messages, in order: all of them, or those before the compaction `before`. One with
 * neither text nor a name has nothing to remind of: it is only counted, in `skipped`. None when that
 * compaction is not there.
 */
export function remembered(model: Model, marks: Marks, names: Readonly<Record<MessageID, string>>, before?: MessageID): { messages: Remembered[]; skipped: number } {
  const messages: Remembered[] = []
  let skipped = 0
  for (const item of model.items) {
    if (item.kind === "compaction" && item.id === before) return { messages, skipped }
    if (item.kind !== "waypoint" || marks.marks[item.id] === undefined) continue
    const name = Object.prototype.hasOwnProperty.call(names, item.id) ? names[item.id] : undefined
    if (item.preview !== "" || name) messages.push({ id: item.id, number: item.number, ...(name ? { name } : {}) })
    else skipped++
  }
  return before === undefined ? { messages, skipped } : { messages: [], skipped: 0 }
}

/** A message's text for the reminder: what shows nothing left out, and cut with "…" when it is long. */
export function excerpt(text: string, limit = REMEMBER_LENGTH): { text: string; cut: boolean } {
  const whole = visible(text).trim()
  const points = Array.from(whole)
  if (points.length <= limit) return { text: whole, cut: false }
  let cut = limit
  while (cut > 0 && !cutsCleanly(points, cut)) cut--
  return { text: `${points.slice(0, cut || limit).join("").trimEnd()}…`, cut: true }
}

/** The reminder: `intro`, then each message under its number and name. */
export function reminder(intro: string, parts: readonly (Omit<Remembered, "id"> & { text: string })[]): string {
  const blocks = parts.map(({ number, name, text }) => [`#${number}${name ? ` · ${name}` : ""}`, ...(text ? [text] : [])].join("\n"))
  return [intro, ...blocks].join("\n\n")
}
