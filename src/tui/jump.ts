// Jumps and ↩ in the terminal. The terminal gives plugins no way to scroll to a message; its own
// commands walk the user's messages one by one from the last. So a jump loads every page into the
// terminal's store, proves that the store and the model list the same messages in the same order,
// then dispatches "last user message" and "previous user message" × the messages after the target.
// A wrong count lands on a wrong message without any error, so when the count can't be proved the
// jump opens the terminal's own "Jump to message" instead.
//
// The terminal scrolls by the heights its rows have when the steps run. Right after pages load,
// markdown replies and a compaction summary do not have their real heights yet (2.6.6: the first
// jump in a terminal just opened landed on question 1 or inside the summary). So when pages were
// missing, a jump waits until the terminal has laid them out (`settled`, or SETTLE_FALLBACK_MS when
// it gives no way to tell) and only then plans and dispatches, once. When none were missing it
// dispatches at once.
//
// A dispatch into a dialog acts on the dialog (2.6.6: "last user message" closed an open palette,
// and what the user typed next went to the prompt). So a jump dispatches only while the terminal's
// input mode is the one it started in; otherwise it is dropped without a word.
import { guard } from "../guard"
import { popBack, pushBack, type ReadingPoint } from "../model/back"
import type { MessageID, Model } from "../model/types"
import type { Texts } from "../view/texts"

/** A message of the terminal's store (`data.session.message.list`); only these fields are read. */
export type StoreMessage = { id: string; type: string; text?: unknown }

export type JumpPlan =
  | { kind: "steps"; steps: number }
  | { kind: "timeline"; reason: "not-loaded" | "no-text" | "mismatch" | "unknown" }

/** Commands of the terminal (2.6.6) a jump dispatches. */
const LAST_USER = "session.messages_last_user"
const PREVIOUS_USER = "session.message.user.previous"
const TIMELINE = "session.timeline"
const LAST = "session.last"

/** When the terminal can't say it has settled: how long a jump waits after loading missing pages. */
export const SETTLE_FALLBACK_MS = 1000

/**
 * Whether the terminal's store lacks pages of `sessionID`, read from its untyped `message.more`
 * (seen in 2.6.6, like `loadMore`). Only a boolean is an answer; anything else, or no such function,
 * is `undefined`, which a jump counts as missing. A throw is left to the caller's guard.
 */
export function morePages(message: unknown, sessionID: string): boolean | undefined {
  if (typeof message !== "object" || message === null) return undefined
  const more = (message as { more?: unknown }).more
  if (typeof more !== "function") return undefined
  const answer: unknown = more.call(message, sessionID)
  return typeof answer === "boolean" ? answer : undefined
}

/** The terminal's user-message navigation skips a message whose text is empty or only whitespace. */
const hasText = (message: StoreMessage) => typeof message.text === "string" && message.text.trim() !== ""

/**
 * How to reach `target` with the terminal's own commands: the number of "previous user message"
 * steps after "last user message", or why it can't be proved, so the timeline opens instead.
 * The store's user messages must be exactly the model's waypoints, in order: a staged revert, a
 * missing page or a message the model does not number all make them differ. One case is known
 * and allowed: a prompt sent while the agent works ("steer") is in the 2.6.6 store after the
 * other user messages, and the terminal's navigation walks over it, so it counts as a step. A
 * pending entry anywhere else, or a "queue" one, was never seen there and falls back.
 */
export function planJump(model: Model, store: readonly StoreMessage[], target: MessageID): JumpPlan {
  if (!model.waypoints.has(target)) return { kind: "timeline", reason: "unknown" }
  const waypoints: MessageID[] = []
  const steer = new Set<string>()
  for (const item of model.items) {
    if (item.kind === "waypoint") waypoints.push(item.id)
    else if (item.kind === "pending" && item.delivery === "steer") steer.add(item.id)
  }
  const storeUsers = store.filter((message) => typeof message === "object" && message !== null && message.type === "user")
  // The waypoints first, in order, then only steer prompts.
  const numbered = storeUsers.slice(0, waypoints.length)
  if (numbered.length !== waypoints.length || numbered.some((message, index) => message.id !== waypoints[index]))
    return { kind: "timeline", reason: "mismatch" }
  if (storeUsers.slice(waypoints.length).some((message) => !steer.has(message.id))) return { kind: "timeline", reason: "mismatch" }
  const at = storeUsers.findIndex((message) => message.id === target)
  const entry = storeUsers[at]
  if (entry === undefined) return { kind: "timeline", reason: "mismatch" }
  if (!hasText(entry)) return { kind: "timeline", reason: "no-text" }
  let steps = 0
  for (const message of storeUsers.slice(at + 1)) if (hasText(message)) steps++
  return { kind: "steps", steps }
}

/** What the user typed after `/wp`: a whole number from 1 to the count, `#` allowed before it. */
const NUMBER = /^#?([1-9][0-9]{0,8})$/

/** The waypoint numbered as `input` says, or nothing when there is none. Never throws. */
export function targetOf(model: Model, input: unknown): { id: MessageID; number: number } | undefined {
  if (typeof input !== "string") return undefined
  const match = NUMBER.exec(input.trim())
  if (!match) return undefined
  const number = Number(match[1])
  if (number > model.count) return undefined
  for (const item of model.items) if (item.kind === "waypoint" && item.number === number) return { id: item.id, number }
  return undefined
}

export interface JumpDeps {
  /** The model of `sessionID` once its complete list is known; undefined for any other session. */
  model(sessionID: string): Model | undefined
  /**
   * The session on screen. When given, a jump whose session is no longer on screen once its pages
   * are loaded dispatches nothing at all, not even "Jump to message", which would open in the other one.
   */
  routed?(): string | undefined
  store(sessionID: string): readonly StoreMessage[]
  /** Loads every page of the session into the terminal's store; `undefined` when the terminal can't. */
  loadAll(sessionID: string): Promise<void> | undefined
  dispatch(id: string): void
  toast(text: string): void
  texts: Pick<Texts, "t" | "number">
  /** The terminal's input mode (`keymap.mode.current()`). A jump dispatches only into the mode it started in. */
  mode(): string
  /**
   * Whether the store lacks pages of the session (the untyped `message.more`). `undefined`, a
   * throw or no function at all count as missing: the jump then waits for the layout.
   */
  more?(sessionID: string): boolean | undefined
  /**
   * Resolves once the terminal has laid out what the jump loaded (`whenQuiet`); `undefined` when it
   * gives no way to tell, and then the jump waits SETTLE_FALLBACK_MS with `delay`.
   */
  settled?(): Promise<void> | undefined
  /** Resolves after `ms` milliseconds. */
  delay?(ms: number): Promise<void>
}

export interface Jumper {
  /** Shows message `target`, numbered `number`, or opens "Jump to message". Never rejects. */
  jump(sessionID: string, target: MessageID, number: number): Promise<void>
  /** Goes back to the message before the last jump, or to the end of the session. Never rejects. */
  back(sessionID: string): Promise<void>
}

/**
 * Jumps and ↩. Back stacks are per session and in memory. Only the newest jump lands: one that
 * is still loading when another starts dispatches nothing. Failures are recorded under
 * `tui.jump` (and `tui.jump.load`, `tui.jump.dispatch`, `tui.jump.toast`) and `tui.back`.
 */
export function createJumper(deps: JumpDeps): Jumper {
  const stacks = new Map<string, readonly ReadingPoint[]>()
  let latest = 0

  const toast = (text: () => string) => guard("tui.jump.toast", () => deps.toast(text()), undefined)
  /** Dispatches each command in order; false when one fails, and then none after it. */
  const dispatch = (...ids: string[]) =>
    guard("tui.jump.dispatch", () => {
      for (const id of ids) deps.dispatch(id)
      return true
    }, false)
  const timeline = (number: number | undefined) => {
    dispatch(TIMELINE)
    if (number !== undefined) toast(() => deps.texts.t("tui.jump.timeline", { number: deps.texts.number(number) }))
  }

  /** The input mode now, or undefined when it can't be read (which drops a jump). */
  const modeNow = () => guard("tui.jump.mode", () => {
    const mode = deps.mode()
    if (typeof mode !== "string") throw new TypeError("mode")
    return mode
  }, undefined)

  /**
   * Whether the jump of `ticket` may still dispatch: it is the newest, its session is on screen and
   * the input mode is the one it started in (no palette or dialog opened since).
   */
  const current = (ticket: number, sessionID: string, mode: string) =>
    ticket === latest && (deps.routed === undefined || guard("tui.jump.routed", () => deps.routed!(), undefined) === sessionID) && modeNow() === mode

  /** How to reach `target` with the store as it is now. */
  const planNow = (sessionID: string, target: MessageID): JumpPlan => {
    const model = guard("tui.jump", () => deps.model(sessionID), undefined)
    if (model === undefined) return { kind: "timeline", reason: "not-loaded" }
    const store = guard("tui.jump.store", () => deps.store(sessionID), [])
    return guard("tui.jump", () => planJump(model, store, target), { kind: "timeline", reason: "mismatch" })
  }

  /** Until the terminal has laid out what was loaded. A wait that fails only ends early. */
  const settle = async () => {
    const signal = guard("tui.jump.settle", () => deps.settled?.(), undefined)
    const wait = signal ?? guard("tui.jump.settle", () => deps.delay?.(SETTLE_FALLBACK_MS), undefined)
    if (wait !== undefined) await guard("tui.jump.settle", () => wait, Promise.resolve())
  }

  /**
   * Lands on `target` and says whether it did. Dispatches the burst once, or Jump to message once
   * (instead of it, or after a burst that failed part way), or nothing.
   */
  async function go(sessionID: string, target: MessageID, number: number | undefined): Promise<boolean> {
    const ticket = ++latest
    const mode = modeNow()
    if (mode === undefined) return false
    // Asked before the load: afterwards the store has them all.
    const missing = guard("tui.jump.more", () => deps.more?.(sessionID), undefined) !== false
    // Boxed, so that `guard` does not take the promise as its own and hide a rejection.
    const loading = guard("tui.jump.load", () => {
      const promise = deps.loadAll(sessionID)
      return promise === undefined ? undefined : { promise }
    }, undefined)
    if (loading === undefined) {
      if (current(ticket, sessionID, mode)) timeline(number)
      return false
    }
    const loaded = await guard("tui.jump.load", async () => (await loading.promise, true), Promise.resolve(false))
    if (!current(ticket, sessionID, mode)) return false
    if (!loaded) {
      timeline(number)
      return false
    }
    if (missing) {
      await settle()
      if (!current(ticket, sessionID, mode)) return false
    }
    const plan = planNow(sessionID, target)
    if (plan.kind === "timeline") {
      timeline(number)
      return false
    }
    if (dispatch(LAST_USER, ...Array.from({ length: plan.steps }, () => PREVIOUS_USER))) return true
    // A step failed and the view stopped part way (M14): Jump to message once, in the same mode.
    if (current(ticket, sessionID, mode)) timeline(number)
    return false
  }

  return {
    jump: (sessionID, target, number) =>
      guard("tui.jump", async () => {
        if (!(await go(sessionID, target, number))) return
        const stack = stacks.get(sessionID) ?? []
        const top = stack.at(-1)
        if (top?.kind === "message" && top.messageID === target) return
        stacks.set(sessionID, pushBack(stack.length === 0 ? [{ kind: "end" }] : stack, { kind: "message", messageID: target }))
      }, Promise.resolve()),

    back: (sessionID) =>
      guard("tui.back", async () => {
        const { rest } = popBack(stacks.get(sessionID) ?? [])
        const top = rest.at(-1)
        if (top?.kind === "message") {
          stacks.set(sessionID, rest)
          const number = guard("tui.back", () => deps.model(sessionID)?.numbers.get(top.messageID), undefined)
          await go(sessionID, top.messageID, number)
          return
        }
        // To the end: at once, but under the same check as every other dispatch.
        const ticket = ++latest
        const mode = modeNow()
        if (mode === undefined) return
        stacks.delete(sessionID)
        if (current(ticket, sessionID, mode)) dispatch(LAST)
      }, Promise.resolve()),
  }
}
