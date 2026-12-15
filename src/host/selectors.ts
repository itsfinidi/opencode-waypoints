// Every string that depends on how OpenCode Desktop builds its session view lives here.
// None of it is a public API: the values were read from Desktop 2.5.1 and confirmed in
// the real app (see section 11 of the design). When a release changes one, this is the
// file to update, and `diagnose` tells which hook stopped matching.
import type { MessageID } from "../model/types"

export const SEL = {
  /** The scroll view of a session's timeline. */
  scroll: '[data-slot="session-timeline-scroll"]',
  /** The element that actually scrolls, inside the scroll view. */
  viewport: ".scroll-view__viewport",
  /** The part of the timeline the composer does not cover; it also holds the scrollbar. */
  visible: '[data-slot="session-timeline-visible"]',
  /** Any row of the timeline. Its data-message-id is the id of the turn it belongs to. */
  row: "[data-timeline-row][data-message-id]",
  /** Rows that count as content when looking for what is being read. */
  readingRow: '[data-timeline-key] [data-timeline-row][data-message-id]:not([data-timeline-row="TurnGap"])',
  /** The row of a message the user sent; the only rows with id="message-<id>". */
  userRow: '[data-timeline-row="UserMessage"][id^="message-"]',
  /** The wrapper the virtual list gives each row; its key survives a remount. */
  keyed: "[data-timeline-key]",
  /** The sticky header over the top of the timeline. */
  sessionTitle: "[data-session-title]",
} as const

/** Width of the app's own scrollbar, at the edge of the visible area. */
export const SCROLLBAR = 12

/** The id attribute of the row of a user's message, which is also the anchor the app navigates to. */
export const rowID = (id: MessageID) => `message-${id}`

/** App commands that step between the user's messages. Not a stable API. */
export const COMMAND = { previous: "message.previous", next: "message.next" } as const
