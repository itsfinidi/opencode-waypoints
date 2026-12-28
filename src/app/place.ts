// Where the strip goes: hung from the composer, in the conversation's left margin, or in a column
// of its own at the window's edge. What `rail.ts` needs to decide and to place it, as plain numbers.

/** The contract that brought the `composer.before` slot (OpenCode Desktop 2.6.4). */
const SINCE = [1, 22] as const

/** Does an app with this plugin contract have `composer.before`? */
export function supportsInside(contract: unknown): boolean {
  const parts = typeof contract === "string" ? /^(\d+)\.(\d+)/.exec(contract) : null
  if (!parts) return false
  const [major, minor] = [Number(parts[1]), Number(parts[2])]
  return major > SINCE[0] || (major === SINCE[0] && minor >= SINCE[1])
}

/** Points from the composer's left edge to the strip: 7 are left between a 16 point square and the text. */
export const INSIDE_LEFT = -11

// Of the height `window.right` has (OpenCode Desktop 2.6.7): the session's header above the
// conversation, and below it the composer with its margins, empty and at its tallest (its text
// scrolls from 180 points on).
const HEADER = 48
const COMPOSER = 117
const COMPOSER_TALLEST = 252
// The agent's question or permission takes the composer's place, and can be higher than any draft.
// This is a question with four options of two lines each and the box to answer (each further one
// adds 53); a permission with a long list of what it is for is about as high.
const CARD = 340
// The pane under the conversation (a terminal placed at the bottom), as high as the app opens it. It
// takes its height from the conversation, and no plugin is told: the strip always leaves it room.
const PANE = 288

/** What the agent waits for, if anything. */
export type Waiting = "question" | "permission" | undefined

/** The height beside the conversation with an empty composer, and with the tallest one or, while the agent waits, its card. */
export function insideRoom(room: number, waiting?: Waiting): { calm: number; tall: number } {
  return { calm: Math.max(0, room - HEADER - COMPOSER), tall: Math.max(0, room - HEADER - (waiting ? CARD : COMPOSER_TALLEST)) }
}

/**
 * How far above the composer a strip `used` points high starts. In the middle of the conversation,
 * or lower where a long draft, the agent's card or the pane at the bottom would otherwise push it
 * under the header: the strip goes up with them. Right above a question, which may have any number of options.
 */
export function lift(room: number, used: number, waiting?: Waiting): number {
  if (waiting === "question") return 0
  const { calm, tall } = insideRoom(room, waiting)
  return Math.max(0, Math.min((calm - used) / 2, tall - used, calm - PANE - used))
}
