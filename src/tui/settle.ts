// When has the terminal laid out what a jump loaded? Its store has every page as soon as `loadMore`
// resolves, but markdown replies and a compaction summary get their real heights over the next
// frames, so steps dispatched before that scroll by heights that change after (seen in 2.6.6: the
// first jump in a terminal just opened landed on question 1 or inside the summary). The only
// signal read is the renderer's own frame counter (`renderer.frameId`, OpenTUI): once no frame has
// been drawn for QUIET_MS, the layout is done. Never longer than SETTLE_LIMIT_MS.
import { guard } from "../guard"

/** No new frame for this long: the terminal has laid out what changed. */
export const QUIET_MS = 175
/** The longest wait, for a terminal that keeps drawing (a spinner while the agent works). */
export const SETTLE_LIMIT_MS = 2000
/** How often the frame counter is read. */
export const TICK_MS = 25

export interface Timers {
  now(): number
  setTimeout(fn: () => void, ms: number): void
}

/**
 * Resolves once `frame()` has not changed for QUIET_MS, or after SETTLE_LIMIT_MS. `undefined` when
 * `frame()` gives no finite number: no signal, so the caller falls back to fixed times. A read that
 * throws later ends the wait early. Never rejects.
 */
export function whenQuiet(frame: () => unknown, timers: Timers): Promise<void> | undefined {
  const read = () => guard("tui.jump.settle", () => {
    const value = frame()
    return typeof value === "number" && Number.isFinite(value) ? value : undefined
  }, undefined)
  const first = read()
  if (first === undefined) return undefined
  return new Promise<void>((resolve) => {
    const started = guard("tui.jump.settle", () => timers.now(), Number.NaN)
    let last = first
    let changed = started
    /** Waits one more tick; false when the wait is over (or a timer call failed). */
    const step = (): boolean => {
      const now = timers.now()
      const value = read()
      if (value === undefined || !Number.isFinite(now) || !Number.isFinite(started)) return false
      if (value !== last) {
        last = value
        changed = now
      }
      if (now - changed >= QUIET_MS || now - started >= SETTLE_LIMIT_MS) return false
      timers.setTimeout(tick, TICK_MS)
      return true
    }
    // Called by the timer: guarded, and a failure ends the wait.
    function tick() {
      if (!guard("tui.jump.settle", step, false)) resolve()
    }
    const scheduled = guard("tui.jump.settle", () => (timers.setTimeout(tick, TICK_MS), true), false)
    if (!scheduled) resolve()
  })
}
