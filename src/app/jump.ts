// Going to a message. The app pages older history in on its own, so a far message may not be
// there yet when the first scroll runs: the jump checks, scrolls again, and gives up with a toast.
// A message that is there may still not end on top: OpenCode Desktop 2.6.1 leaves it a little
// down after the first scroll and reads the reply above it, so the jump scrolls once more.
import type { MessageID } from "../model/types"
import type { Texts } from "../view/texts"

/** How often a jump checks whether its message is there. */
export const CHECK_SECONDS = 0.25
/** How long a scroll gets to bring the message in before the next one. */
export const RETRY_SECONDS = 1.5
export const MAX_SCROLLS = 3
/** How long a loaded message gets to become the one read before the one more scroll. */
export const SETTLE_SECONDS = 0.5
/** When a jump gives up. */
export const GIVE_UP_SECONDS = 6

// Elapsed time is summed in steps of 0.25 s; this absorbs the rounding of the sums.
const EPSILON = 1e-9

export interface JumperDeps {
  /** `Timeline.ScrollToMessage`. */
  scroll(sessionID: string, messageID: MessageID): boolean
  /** The message is among the turns the app has loaded. */
  loaded(sessionID: string, messageID: MessageID): boolean
  /** The user message being read: the one at the top of the conversation, or the one its reply answers. */
  active(): MessageID | undefined
  delay(seconds: number, fn: () => void): { cancel(): void }
  toast(text: string): void
  texts: Pick<Texts, "t" | "number">
  /** `seeking()` changed. */
  changed?(): void
}

export interface Jumper {
  /**
   * Goes to `messageID`, the message numbered `number`. Stops any jump under way. `above` is the
   * user message just before it, where OpenCode Desktop 2.6.1's first scroll leaves the app reading.
   */
  jump(sessionID: string, messageID: MessageID, number: number, above?: MessageID): void
  /** Stops the jump under way, without a toast. */
  cancel(): void
  /** The number of the message a jump is looking for. */
  seeking(): number | undefined
}

interface Run {
  sessionID: string
  messageID: MessageID
  number: number
  above: MessageID | undefined
  /** The message being read when the first scroll was issued. */
  from: MessageID | undefined
  scrolls: number
  elapsed: number
  sinceScroll: number
  /** The message was there and the one more scroll ran. */
  corrected: boolean
  timer?: { cancel(): void }
}

/**
 * Scrolls, checks every 0.25 s, scrolls again when the message is still not loaded after 1.5 s:
 * three scrolls and six seconds at most, then one toast. Once the message is loaded the jump ends
 * when the app reads it; if it does not 0.5 s after a scroll, one more scroll, and then it ends
 * anyway (the last screenful can never be on top). The one more scroll runs only while the app
 * still reads where the jump started or just above the target: a user who has scrolled elsewhere
 * is not pulled back. A dependency that throws ends the jump.
 */
export function createJumper(deps: JumperDeps): Jumper {
  let run: Run | undefined

  const quietly = (fn: () => void) => {
    try {
      fn()
    } catch {
      // A toast or a redraw that fails must not keep the jump alive.
    }
  }
  function end(failed: boolean) {
    const done = run
    if (!done) return
    run = undefined
    quietly(() => done.timer?.cancel())
    if (failed) quietly(() => deps.toast(deps.texts.t("jump.failed", { number: deps.texts.number(done.number) })))
    quietly(() => deps.changed?.())
  }
  function scroll(current: Run) {
    current.scrolls++
    current.sinceScroll = 0
    deps.scroll(current.sessionID, current.messageID)
  }
  /** The app reads where the jump started, or just above the target where the first scroll stops. */
  function stayed(current: Run) {
    const now = deps.active()
    return now === current.from || (current.above !== undefined && now === current.above)
  }
  function wait(current: Run) {
    current.timer = deps.delay(CHECK_SECONDS, () => tick(current))
  }
  function tick(current: Run) {
    if (run !== current) return
    try {
      current.elapsed += CHECK_SECONDS
      current.sinceScroll += CHECK_SECONDS
      if (deps.active() === current.messageID) return end(false)
      if (deps.loaded(current.sessionID, current.messageID)) {
        if (current.sinceScroll < SETTLE_SECONDS - EPSILON) return wait(current)
        if (current.corrected || current.scrolls >= MAX_SCROLLS) return end(false)
        // The user has scrolled elsewhere meanwhile: leave them there.
        if (!stayed(current)) return end(false)
        current.corrected = true
        scroll(current)
        return wait(current)
      }
      if (current.elapsed >= GIVE_UP_SECONDS - EPSILON) return end(true)
      if (current.sinceScroll >= RETRY_SECONDS - EPSILON && current.scrolls < MAX_SCROLLS) scroll(current)
      wait(current)
    } catch {
      if (run === current) end(false)
    }
  }

  return {
    jump(sessionID, messageID, number, above) {
      end(false)
      const current: Run = { sessionID, messageID, number, above, from: undefined, scrolls: 0, elapsed: 0, sinceScroll: 0, corrected: false }
      run = current
      try {
        current.from = deps.active()
        scroll(current)
        wait(current)
        quietly(() => deps.changed?.())
      } catch {
        if (run === current) end(false)
      }
    },
    cancel: () => end(false),
    seeking: () => run?.number,
  }
}
