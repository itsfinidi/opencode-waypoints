// Which marked messages the agent can be reminded of, and the text that does it.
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
 * neither text nor a name has nothing to remind of. None when that compaction is not there.
 */
export function remembered(model: Model, marks: Marks, names: Readonly<Record<MessageID, string>>, before?: MessageID): Remembered[] {
  const found: Remembered[] = []
  for (const item of model.items) {
    if (item.kind === "compaction" && item.id === before) return found
    if (item.kind !== "waypoint" || marks.marks[item.id] === undefined) continue
    const name = Object.prototype.hasOwnProperty.call(names, item.id) ? names[item.id] : undefined
    if (item.preview !== "" || name) found.push({ id: item.id, number: item.number, ...(name ? { name } : {}) })
  }
  return before === undefined ? found : []
}

/** A message's text for the reminder: what shows nothing left out, and cut with "…" when it is long. */
export function excerpt(text: string, limit = REMEMBER_LENGTH): { text: string; cut: boolean } {
  const whole = visible(text).trim()
  let count = 0
  let end = 0
  for (const point of whole) {
    if (count++ === limit) return { text: `${whole.slice(0, end).trimEnd()}…`, cut: true }
    end += point.length
  }
  return { text: whole, cut: false }
}

/** The reminder: `intro`, then each message under its number and name. */
export function reminder(intro: string, parts: readonly (Omit<Remembered, "id"> & { text: string })[]): string {
  const blocks = parts.map(({ number, name, text }) => [`#${number}${name ? ` · ${name}` : ""}`, ...(text ? [text] : [])].join("\n"))
  return [intro, ...blocks].join("\n\n")
}
