import type { MessageID } from "./types"

/** How many reading points "go back" remembers per session. */
export const BACK_MAX = 20

/** Where the user was reading: at the end of the session, or at a row of a turn. */
export type ReadingPoint =
  | { kind: "end" }
  /** `key` is the row's timeline key; `offset` its distance in px from the top of the reading area. */
  | { kind: "row"; turnID: MessageID; key: string; offset: number }

export function pushBack(stack: readonly ReadingPoint[], point: ReadingPoint): readonly ReadingPoint[] {
  return [...stack, point].slice(-BACK_MAX)
}

export function popBack(stack: readonly ReadingPoint[]): { point: ReadingPoint | undefined; rest: readonly ReadingPoint[] } {
  return { point: stack.at(-1), rest: stack.slice(0, -1) }
}
