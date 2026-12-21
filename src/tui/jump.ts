// Jumps and ↩ in the terminal. The terminal gives plugins no way to scroll to a message; its own
// commands walk the user's messages one by one from the last. So a jump loads every page into the
// terminal's store, proves that the store and the model list the same messages in the same order,
// then dispatches "last user message" and "previous user message" × the messages after the target.
// A wrong count lands on a wrong message without any error, so when the count can't be proved the
// jump opens the terminal's own "Jump to message" instead.
//
// The terminal scrolls by the heights its rows have when the steps run. Right after the pages load,
// markdown replies and a compaction summary do not have their real heights yet (2.6.6: the first
// jump in a terminal just opened landed on question 1 or inside the summary). So every jump
// dispatches the same navigation again once the terminal has laid out its rows (`settled`), or at
// fixed times (JUMP_AGAIN_AT) when it gives no way to tell. Going to the same place again changes
// nothing when the first burst was right.
import { guard, guardAsync } from "../guard"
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

/** When the terminal can't say it has settled: the times, in ms after the burst, of the jumps again. */
export const JUMP_AGAIN_AT = [400, 1200] as const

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
  /**
   * Resolves once the terminal has laid out what the jump loaded and scrolled (`whenQuiet`);
   * `undefined` when it gives no way to tell, and then `delay` gives the times. Without either, a
   * jump dispatches once.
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

  /** Whether the jump of `ticket` is still the newest and its session still on screen. */
  const current = (ticket: number, sessionID: string) =>
    ticket === latest && (deps.routed === undefined || guard("tui.jump.routed", () => deps.routed!(), undefined) === sessionID)

  /** How to reach `target` with the store as it is now. */
  const planNow = (sessionID: string, target: MessageID): JumpPlan => {
    const model = guard("tui.jump", () => deps.model(sessionID), undefined)
    if (model === undefined) return { kind: "timeline", reason: "not-loaded" }
    const store = guard("tui.jump.store", () => deps.store(sessionID), [])
    return guard("tui.jump", () => planJump(model, store, target), { kind: "timeline", reason: "mismatch" })
  }

  const burst = (steps: number) => dispatch(LAST_USER, ...Array.from({ length: steps }, () => PREVIOUS_USER))

  /**
   * The same navigation again, planned on the store as it is then, once the terminal has laid out
   * its rows. A newer jump, a ↩ or another session on screen cancels it.
   */
  async function again(ticket: number, sessionID: string, target: MessageID, number: number | undefined): Promise<void> {
    const settle = guard("tui.jump.settle", () => deps.settled?.(), undefined)
    const waits: (() => Promise<void>)[] =
      settle !== undefined
        ? [() => settle]
        : deps.delay === undefined
          ? []
          : JUMP_AGAIN_AT.map((at, index) => () => deps.delay!(at - (index === 0 ? 0 : JUMP_AGAIN_AT[index - 1]!)))
    for (const wait of waits) {
      // A wait that fails only comes early.
      await guard("tui.jump.settle", wait, Promise.resolve())
      if (!current(ticket, sessionID)) return
      const plan = planNow(sessionID, target)
      if (plan.kind === "timeline") {
        timeline(number)
        return
      }
      if (!burst(plan.steps)) return
    }
  }

  /** Lands on `target` and says whether it did. */
  async function go(sessionID: string, target: MessageID, number: number | undefined): Promise<boolean> {
    const ticket = ++latest
    // Boxed, so that `guard` does not take the promise as its own and hide a rejection.
    const loading = guard("tui.jump.load", () => {
      const promise = deps.loadAll(sessionID)
      return promise === undefined ? undefined : { promise }
    }, undefined)
    if (loading === undefined) {
      timeline(number)
      return false
    }
    const loaded = await guard("tui.jump.load", async () => (await loading.promise, true), Promise.resolve(false))
    if (ticket !== latest) return false
    if (deps.routed !== undefined && guard("tui.jump.routed", () => deps.routed!(), undefined) !== sessionID) return false
    if (!loaded) {
      timeline(number)
      return false
    }
    const plan = planNow(sessionID, target)
    if (plan.kind === "timeline") {
      timeline(number)
      return false
    }
    if (!burst(plan.steps)) return false
    guardAsync("tui.jump.again", () => again(ticket, sessionID, target, number))
    return true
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
        latest++
        stacks.delete(sessionID)
        dispatch(LAST)
      }, Promise.resolve()),
  }
}
