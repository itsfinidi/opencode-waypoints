import type { MessageID } from "../model/types"
import { SEL } from "./selectors"
import { titleHeight, type Timeline } from "./timeline"

/** A row needs more than this many px showing under the header to count as being read. */
export const TOP_SLACK = 8
/** Closer than this to the bottom counts as reading the end of the session. */
export const END_SLACK = 12

/**
 * The turn being read: the turn of the first content row under the header, or "end" at
 * the bottom of the session. The id is the turn's, which is a user's message unless the
 * turn began with something else, such as a shell command.
 */
export function turnInView(timeline: Timeline): MessageID | "end" | undefined {
  const viewport = timeline.viewport
  if (viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < END_SLACK) return "end"
  const line = viewport.getBoundingClientRect().top + titleHeight(timeline) + TOP_SLACK
  for (const row of viewport.querySelectorAll<HTMLElement>(SEL.readingRow)) {
    if (row.getBoundingClientRect().bottom > line) return row.dataset.messageId
  }
  return undefined
}
