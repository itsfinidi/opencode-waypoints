import type { Item, MessageID, Model, ModelInput } from "./types"

/** Longest preview, in user-perceived characters. */
export const PREVIEW_MAX = 280

const segmenter = new Intl.Segmenter()
const EMPTY: Model = { items: [], count: 0, numbers: new Map() }

/** One line of plain text for a preview: whitespace collapsed, cut on a character boundary. */
export function preview(text: string): string {
  const line = text.replace(/\s+/g, " ").trim()
  // A string is never shorter in UTF-16 units than in characters, so this needs no segmenting.
  if (line.length <= PREVIEW_MAX) return line
  let count = 0
  for (const { index } of segmenter.segment(line)) {
    if (count === PREVIEW_MAX) return `${line.slice(0, index)}…`
    count++
  }
  return line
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
    items.push({ kind: "waypoint", id: user.id, number, created: user.created, preview: preview(user.displayText ?? user.text), files: user.files })
  }
  placeCompactionsBefore(Infinity)
  for (const item of input.pending) items.push({ kind: "pending", id: item.id, delivery: item.delivery, preview: preview(item.text) })
  return { items, count: numbers.size, numbers }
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
