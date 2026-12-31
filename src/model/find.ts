// Finding one of the user's messages by a word of its start.
import type { Model, Waypoint } from "./types"

/** Letters compared without case or accents. */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

/** Whether what was typed is the number of a message, "7" or "#7", and not words. */
export const isNumber = (query: string) => /^#?\d+$/.test(query.trim())

/** The messages whose start has every word of `query`, newest first. None for an empty query or a bare number: "99" is message 99 or nothing. */
export function find(model: Model, query: string): Waypoint[] {
  if (isNumber(query)) return []
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  return [...model.waypoints.values()].reverse().filter((item) => {
    const text = fold(item.preview)
    return words.every((word) => text.includes(word))
  })
}
