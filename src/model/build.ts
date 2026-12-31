import { hidden } from "./plain"
import type { Item, MessageID, Model, ModelInput, Waypoint } from "./types"

/** Longest preview, in code points, before stepping back to a whole character. */
export const PREVIEW_MAX = 280

const EMPTY: Model = { items: [], count: 0, numbers: new Map(), waypoints: new Map() }

/**
 * One line of plain text for a preview: whitespace collapsed, what shows nothing left out (`hidden`), cut after `limit` code
 * points and then stepped back to a place between two characters. The engine has no
 * segmenter, so the cut follows a few rules: it counts code points (never half of a
 * surrogate pair) and never falls before a combining mark, a variation selector or a skin
 * tone, between the two indicators of a flag, or on either side of a zero-width joiner.
 * When no such place is left, it cuts at the limit.
 */
export function preview(text: string, limit = PREVIEW_MAX): string {
  // Stop as soon as the cut is known. A loaded reply can be much longer than its preview.
  const points: string[] = []
  let space = false
  for (const point of text) {
    if (hidden(point, points.at(-1))) continue
    if (/[\s\x85]/.test(point)) {
      space = points.length > 0
      continue
    }
    if (space) points.push(" ")
    space = false
    points.push(point)
    if (points.length > limit) break
  }
  if (points.length <= limit) return points.join("")
  let cut = limit
  while (cut > 0 && !cutsCleanly(points, cut)) cut--
  return `${points.slice(0, cut || limit).join("").trimEnd()}…`
}

const ZWJ = "\u200D"

const regional = (point: string | undefined) => {
  const code = point?.codePointAt(0) ?? 0
  return code >= 0x1f1e6 && code <= 0x1f1ff
}

/** Whether a cut between two code points leaves both characters whole. */
export function cutsCleanly(points: readonly string[], cut: number) {
  if (joins(points[cut]) || points[cut - 1] === ZWJ) return false
  if (!regional(points[cut])) return true
  // Consecutive regional indicators pair from the start of the run.
  let start = cut
  while (regional(points[start - 1])) start--
  return (cut - start) % 2 === 0
}

/** Whether a code point belongs to the character before it. */
const joins = (point: string | undefined) => {
  const code = point?.codePointAt(0) ?? 0
  return (
    (code >= 0x0300 && code <= 0x036f) ||
    (code >= 0x1ab0 && code <= 0x1aff) ||
    (code >= 0x20d0 && code <= 0x20ff) ||
    (code >= 0xfe20 && code <= 0xfe2f) ||
    code === 0x200d ||
    code === 0xfe0e ||
    code === 0xfe0f ||
    (code >= 0x1f3fb && code <= 0x1f3ff)
  )
}

/**
 * Numbers the user's messages by their position in the transcript.
 *
 * A message counts once it is delivered and not hidden by a staged revert. Prompts still
 * in the inbox come last, without a number. A compaction sits before the first waypoint
 * created after it; it never changes a number.
 */
export function buildModel(input: ModelInput): Model {
  if (input.child) return EMPTY
  const pending = new Set(input.pending.map((item) => item.id))
  const boundary = input.revertMessageID
  // The app hides a staged revert with this same string comparison.
  const hidden = (id: MessageID) => boundary !== undefined && id >= boundary
  const compactions = input.compactions
    .filter((item) => item.status !== "failed" && !hidden(item.id))
    .toSorted((left, right) => left.created - right.created)

  const items: Item[] = []
  const numbers = new Map<MessageID, number>()
  const waypoints = new Map<MessageID, Waypoint>()
  let next = 0
  const placeCompactionsBefore = (created: number) => {
    for (let item = compactions[next]; item && item.created < created; item = compactions[++next])
      items.push({ kind: "compaction", id: item.id, created: item.created, status: item.status as "running" | "completed", reason: item.reason })
  }

  for (const user of input.users) {
    if (pending.has(user.id) || hidden(user.id) || numbers.has(user.id)) continue
    placeCompactionsBefore(user.created)
    const number = numbers.size + 1
    numbers.set(user.id, number)
    const waypoint: Waypoint = { kind: "waypoint", id: user.id, number, created: user.created, preview: preview(user.displayText ?? user.text), files: user.files }
    waypoints.set(user.id, waypoint)
    items.push(waypoint)
  }
  placeCompactionsBefore(Infinity)
  for (const item of input.pending) items.push({ kind: "pending", id: item.id, delivery: item.delivery, preview: preview(item.text) })
  return { items, count: numbers.size, numbers, waypoints }
}

/**
 * The waypoint a turn belongs to. A turn that starts with the user's message is that
 * waypoint; any other turn (a shell command, a truncated page) belongs to the last
 * waypoint before it among the messages the app has loaded.
 */
export function waypointFor(model: Model, loadedOrder: readonly MessageID[], turnID: MessageID): MessageID | undefined {
  if (model.numbers.has(turnID)) return turnID
  for (let index = loadedOrder.indexOf(turnID) - 1; index >= 0; index--) {
    const id = loadedOrder[index]
    if (id !== undefined && model.numbers.has(id)) return id
  }
  return undefined
}
