import type { MessageID } from "./types"

/** How many reading points "go back" remembers per session. */
export const BACK_MAX = 20

/** Where the user was reading: at the end of the session, or at a message. */
export type ReadingPoint = { kind: "end" } | { kind: "message"; messageID: MessageID }

export function pushBack(stack: readonly ReadingPoint[], point: ReadingPoint): readonly ReadingPoint[] {
  return [...stack, point].slice(-BACK_MAX)
}

export function popBack(stack: readonly ReadingPoint[]): { point: ReadingPoint | undefined; rest: readonly ReadingPoint[] } {
  return { point: stack.at(-1), rest: stack.slice(0, -1) }
}
