import type { Item, MessageID } from "./types"

/** The start of a new day. `id` and `created` are those of the waypoint that follows. */
export type Day = { kind: "day"; id: MessageID; created: number }

export type Row = Item | Day

/**
 * Puts a day before the first message of each day but the first one, comparing every
 * message with the one before it in the list. `dayOf` names the day of a time; nothing
 * here reads the clock or the time zone.
 *
 * A compaction between the two messages stays on its own side: the day goes before the
 * first compaction that is no longer on the earlier message's day. Trailing compactions and
 * pending prompts never start a day. The same array comes back when no day changes.
 */
export function withDays(items: readonly Item[], dayOf: (created: number) => string | number): readonly Row[] {
  // Each day, by the index in `items` of the row it goes before.
  const days = new Map<number, Day>()
  // The day of the last message, once there is one.
  let previous: string | number | undefined
  // The first compaction since that message that is on another day than it, if any.
  let compaction = -1
  items.forEach((item, index) => {
    if (item.kind === "compaction") {
      if (previous !== undefined && compaction < 0 && dayOf(item.created) !== previous) compaction = index
    } else if (item.kind === "waypoint") {
      const day = dayOf(item.created)
      if (previous !== undefined && day !== previous) days.set(compaction < 0 ? index : compaction, { kind: "day", id: item.id, created: item.created })
      previous = day
      compaction = -1
    }
  })
  if (days.size === 0) return items

  const rows: Row[] = []
  items.forEach((item, index) => {
    const day = days.get(index)
    if (day) rows.push(day)
    rows.push(item)
  })
  return rows
}
