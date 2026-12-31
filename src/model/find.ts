// Finding one of the user's messages by a word of its start.
import type { Model, Waypoint } from "./types"

/** Letters compared without case or accents. */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

/** The messages whose start has every word of `query`, newest first. None for an empty query. */
export function find(model: Model, query: string): Waypoint[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  return [...model.waypoints.values()].reverse().filter((item) => {
    const text = fold(item.preview)
    return words.every((word) => text.includes(word))
  })
}
