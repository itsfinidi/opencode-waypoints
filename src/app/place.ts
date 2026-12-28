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

/** Points from the composer's left edge to the strip: 4 are left between an 18 point square and the text. */
export const INSIDE_LEFT = -10

// Of the height `window.right` has (OpenCode Desktop 2.6.7): the session's header above the
// conversation, and below it the composer with its margins, empty and at its tallest (its text
// scrolls from 180 points on).
const HEADER = 48
const COMPOSER = 117
const COMPOSER_TALLEST = 252
// The agent's question takes the composer's place and has no top height. This is a
// question with four options of two lines each and the box to answer; each further one adds 53.
const QUESTION = 340

/**
 * The height beside the conversation with an empty composer, and with the tallest one; while the
 * agent waits for an answer (`asking`), with a question over it.
 */
export function insideRoom(room: number, asking = false): { calm: number; tall: number } {
  return { calm: Math.max(0, room - HEADER - COMPOSER), tall: Math.max(0, room - HEADER - (asking ? QUESTION : COMPOSER_TALLEST)) }
}

/**
 * How far above the composer a strip `used` points high starts. In the middle of the conversation,
 * or lower where a long draft would otherwise push it under the header: the strip goes up with the
 * composer. Right above it while the agent waits for an answer, so that a tall question leaves it on screen.
 */
export function lift(room: number, used: number, asking = false): number {
  if (asking) return 0
  const { calm, tall } = insideRoom(room)
  return Math.max(0, Math.min((calm - used) / 2, tall - used))
}
