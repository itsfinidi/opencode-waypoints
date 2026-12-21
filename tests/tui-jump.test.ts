import { describe, expect, test } from "vitest"
import { problems } from "../src/guard"
import { buildModel } from "../src/model/build"
import type { Model, PendingInput, UserInput } from "../src/model/types"
import { createJumper, planJump, targetOf, type JumpDeps, type StoreMessage } from "../src/tui/jump"
import { createTexts } from "../src/tui/texts"

const SESSION = "ses_sample0000000000000000"
const id = (n: number) => `msg_${String(n).padStart(4, "0")}`

function users(count: number, over: Record<number, Partial<UserInput>> = {}): UserInput[] {
  return Array.from({ length: count }, (_, index) => ({ id: id(index + 1), created: 1797521844324 + index * 1000, text: `message ${index + 1}`, files: 0, ...over[index + 1] }))
}

function model(list: readonly UserInput[], pending: readonly PendingInput[] = []): Model {
  return buildModel({ users: list, compactions: [], pending, child: false })
}

/** The terminal's store for the same messages: each user message followed by a reply. */
function store(list: readonly UserInput[]): StoreMessage[] {
  return list.flatMap((user) => [
    { id: user.id, type: "user", text: user.text },
    { id: `${user.id}_reply`, type: "assistant" },
  ])
}

describe("planJump", () => {
  test("last message needs 0 steps", () => {
    const list = users(5)
    expect(planJump(model(list), store(list), id(5))).toEqual({ kind: "steps", steps: 0 })
  })

  test("230 messages, target 115 needs 115 steps", () => {
    const list = users(230)
    expect(planJump(model(list), store(list), id(115))).toEqual({ kind: "steps", steps: 115 })
    expect(planJump(model(list), store(list), id(1))).toEqual({ kind: "steps", steps: 229 })
  })

  test("whitespace-only message is skipped in the count and is not a target", () => {
    const list = users(6, { 3: { text: "  ", files: 1 } })
    const m = model(list)
    expect(m.numbers.get(id(3))).toBe(3)
    // Messages 4, 5 and 6 have text; 3 does not count for the targets before it.
    expect(planJump(m, store(list), id(2))).toEqual({ kind: "steps", steps: 3 })
    expect(planJump(m, store(list), id(1))).toEqual({ kind: "steps", steps: 4 })
    expect(planJump(m, store(list), id(4))).toEqual({ kind: "steps", steps: 2 })
    expect(planJump(m, store(list), id(3))).toEqual({ kind: "timeline", reason: "no-text" })
    // A store entry with no text at all, or a text that is not a string, is no target either.
    const odd = store(list).map((message) => (message.id === id(3) ? { id: message.id, type: "user" } : message.id === id(5) ? { ...message, text: 42 } : message))
    expect(planJump(m, odd, id(3))).toEqual({ kind: "timeline", reason: "no-text" })
    expect(planJump(m, odd, id(5))).toEqual({ kind: "timeline", reason: "no-text" })
    expect(planJump(m, odd, id(2))).toEqual({ kind: "steps", steps: 2 })
  })

  test("store with a reverted message falls back", () => {
    const list = users(6)
    // A staged revert from message 5 on: the model hides 5 and 6, the terminal's store still lists them.
    const hidden = buildModel({ users: list, compactions: [], pending: [], child: false, revertMessageID: id(5) })
    expect(hidden.count).toBe(4)
    expect(planJump(hidden, store(list), id(2))).toEqual({ kind: "timeline", reason: "mismatch" })
    // A user message in the store that the model never had.
    const extra = [...store(list.slice(0, 3)), { id: "msg_0003a", type: "user", text: "extra" }, ...store(list.slice(3))]
    expect(planJump(model(list), extra, id(2))).toEqual({ kind: "timeline", reason: "mismatch" })
    // The same messages in another order.
    const swapped = store([list[1]!, list[0]!, ...list.slice(2)])
    expect(planJump(model(list), swapped, id(4))).toEqual({ kind: "timeline", reason: "mismatch" })
  })

  test("store missing older pages falls back", () => {
    const list = users(230)
    expect(planJump(model(list), store(list.slice(-20)), id(220))).toEqual({ kind: "timeline", reason: "mismatch" })
  })

  test("pending prompts do not affect the check", () => {
    const list = users(4)
    const pending: PendingInput[] = [{ id: "msg_9001", delivery: "queue", text: "later" }, { id: "msg_9002", delivery: "steer", text: "now" }]
    const m = model(list, pending)
    expect(m.items.filter((item) => item.kind === "pending")).toHaveLength(2)
    expect(planJump(m, store(list), id(2))).toEqual({ kind: "steps", steps: 2 })
  })

  test("a steer prompt the store lists after the last waypoint is a step, not a mismatch", () => {
    // Seen in the 2.6.6 terminal: a prompt sent while the agent works ("delivery": "steer") is in
    // its store as a user message with its text, after the others, and the terminal's own
    // navigation walks over it (dev/check-tui.mjs T11).
    const list = users(4)
    const pending: PendingInput[] = [{ id: "msg_9001", delivery: "steer", text: "later" }, { id: "msg_9002", delivery: "steer", text: "now" }]
    const m = model(list, pending)
    const one = [...store(list), { id: "msg_9001", type: "user", text: "later" }]
    expect(planJump(m, one, id(2))).toEqual({ kind: "steps", steps: 3 })
    const both = [...one, { id: "msg_9002", type: "user", text: "now" }]
    expect(planJump(m, both, id(2))).toEqual({ kind: "steps", steps: 4 })
    expect(planJump(m, both, id(4))).toEqual({ kind: "steps", steps: 2 })
    // One without text is skipped by the terminal, so it is no step either.
    const blank = [...one, { id: "msg_9002", type: "user", text: " " }]
    expect(planJump(m, blank, id(2))).toEqual({ kind: "steps", steps: 3 })
    // A user message the model has neither as a waypoint nor as pending still proves nothing.
    expect(planJump(m, [...both, { id: "msg_9003", type: "user", text: "who" }], id(2))).toEqual({ kind: "timeline", reason: "mismatch" })
    expect(planJump(model(list), one, id(2))).toEqual({ kind: "timeline", reason: "mismatch" })
  })

  test("a pending entry the terminal was not seen to walk over falls back", () => {
    const list = users(4)
    // "queue": never seen in the terminal's store, so how its navigation treats it is not known.
    const queued = model(list, [{ id: "msg_9001", delivery: "queue", text: "later" }])
    expect(planJump(queued, [...store(list), { id: "msg_9001", type: "user", text: "later" }], id(2))).toEqual({ kind: "timeline", reason: "mismatch" })
    // A steer entry before a waypoint: not where the terminal was seen to put one.
    const steer = model(list, [{ id: "msg_9001", delivery: "steer", text: "now" }])
    const middle = [...store(list.slice(0, 3)), { id: "msg_9001", type: "user", text: "now" }, ...store(list.slice(3))]
    expect(planJump(steer, middle, id(2))).toEqual({ kind: "timeline", reason: "mismatch" })
    // A steer entry after a queue entry: the queue one still decides.
    const mixed = model(list, [{ id: "msg_9001", delivery: "queue", text: "later" }, { id: "msg_9002", delivery: "steer", text: "now" }])
    const after = [...store(list), { id: "msg_9001", type: "user", text: "later" }, { id: "msg_9002", type: "user", text: "now" }]
    expect(planJump(mixed, after, id(2))).toEqual({ kind: "timeline", reason: "mismatch" })
    // A queue entry the store does not list yet changes nothing.
    expect(planJump(mixed, [...store(list), { id: "msg_9002", type: "user", text: "now" }], id(2))).toEqual({ kind: "steps", steps: 3 })
  })

  test("unknown target", () => {
    const list = users(4)
    expect(planJump(model(list), store(list), "msg_nope")).toEqual({ kind: "timeline", reason: "unknown" })
    // A pending prompt has no number: it is no target.
    const m = model(list, [{ id: "msg_9001", delivery: "queue", text: "later" }])
    expect(planJump(m, store(list), "msg_9001")).toEqual({ kind: "timeline", reason: "unknown" })
    // Unknown wins over a store that does not match.
    expect(planJump(model(list), [], "msg_nope")).toEqual({ kind: "timeline", reason: "unknown" })
  })
})

/** A terminal for the jumper: what it dispatched and toasted, in order. */
function fakeTerminal(list: readonly UserInput[], over: Partial<JumpDeps> = {}) {
  const log: string[] = []
  const texts = createTexts("en", () => 0)
  const deps: JumpDeps = {
    model: () => model(list),
    store: () => store(list),
    loadAll: async () => void log.push("loadAll"),
    dispatch: (command) => void log.push(command),
    toast: (text) => void log.push(`toast ${text}`),
    texts,
    ...over,
  }
  const dispatched = () => log.filter((entry) => entry.startsWith("session."))
  return { log, deps, dispatched, texts }
}

/** `previous` dispatched `n` times. */
const previous = (n: number) => Array.from({ length: n }, () => "session.message.user.previous")

describe("createJumper", () => {
  test("no loadMore opens the timeline", async () => {
    const list = users(10)
    const { log, deps, texts } = fakeTerminal(list, { loadAll: () => undefined })
    const jumper = createJumper(deps)
    await jumper.jump(SESSION, id(4), 4)
    expect(log).toEqual(["session.timeline", `toast ${texts.t("tui.jump.timeline", { number: texts.number(4) })}`])
    // Nothing was pushed: going back goes to the end of the session.
    log.length = 0
    await jumper.back(SESSION)
    expect(log).toEqual(["session.last"])
  })

  test("dispatches last_user then previous × steps in order", async () => {
    const list = users(10)
    const { log, deps } = fakeTerminal(list)
    await createJumper(deps).jump(SESSION, id(7), 7)
    expect(log).toEqual(["loadAll", "session.messages_last_user", ...previous(3)])
  })

  test("a newer jump cancels the older one", async () => {
    const list = users(10)
    const loads: (() => void)[] = []
    const { deps, dispatched } = fakeTerminal(list, { loadAll: () => new Promise<void>((resolve) => void loads.push(resolve)) })
    const jumper = createJumper(deps)
    const first = jumper.jump(SESSION, id(2), 2)
    const second = jumper.jump(SESSION, id(8), 8)
    loads[1]!()
    await second
    loads[0]!()
    await first
    expect(dispatched()).toEqual(["session.messages_last_user", ...previous(2)])
    // Only the second target is on the back stack.
    await jumper.back(SESSION)
    expect(dispatched().slice(3)).toEqual(["session.last"])
  })

  test("back after two jumps returns to the first target", async () => {
    const list = users(10)
    const { log, deps, dispatched } = fakeTerminal(list)
    const jumper = createJumper(deps)
    await jumper.jump(SESSION, id(3), 3)
    await jumper.jump(SESSION, id(9), 9)
    log.length = 0
    await jumper.back(SESSION)
    expect(dispatched()).toEqual(["session.messages_last_user", ...previous(7)])
    // That back pushed nothing: the next one goes to the end and empties the stack.
    log.length = 0
    await jumper.back(SESSION)
    expect(dispatched()).toEqual(["session.last"])
    log.length = 0
    await jumper.back(SESSION)
    expect(dispatched()).toEqual(["session.last"])
  })

  test("back with nothing left goes to session.last", async () => {
    const list = users(10)
    const { log, deps } = fakeTerminal(list)
    const jumper = createJumper(deps)
    await jumper.back(SESSION)
    expect(log).toEqual(["session.last"])
    // Stacks are per session: a jump in another session leaves this one empty.
    await jumper.jump("ses_other", id(5), 5)
    log.length = 0
    await jumper.back(SESSION)
    expect(log).toEqual(["session.last"])
  })

  test("a jump that can't be proved safe opens the timeline and keeps the stack", async () => {
    const list = users(10)
    const { log, deps, texts } = fakeTerminal(list, { store: () => store(list.slice(-3)) })
    const jumper = createJumper(deps)
    await jumper.jump(SESSION, id(2), 2)
    expect(log).toEqual(["loadAll", "session.timeline", `toast ${texts.t("tui.jump.timeline", { number: texts.number(2) })}`])
    log.length = 0
    await jumper.back(SESSION)
    expect(log).toEqual(["session.last"])
  })

  test("failing terminal calls never reject and never land blindly", async () => {
    const list = users(10)
    // The preload fails: no steps, the timeline instead.
    const rejected = fakeTerminal(list, { loadAll: () => Promise.reject(new Error("boom")) })
    await expect(createJumper(rejected.deps).jump(SESSION, id(2), 2)).resolves.toBeUndefined()
    expect(rejected.dispatched()).toEqual(["session.timeline"])
    const thrown = fakeTerminal(list, { loadAll: () => { throw new Error("boom") } })
    await expect(createJumper(thrown.deps).jump(SESSION, id(2), 2)).resolves.toBeUndefined()
    expect(thrown.dispatched()).toEqual(["session.timeline"])
    // No model yet: the timeline.
    const empty = fakeTerminal(list, { model: () => undefined })
    await createJumper(empty.deps).jump(SESSION, id(2), 2)
    expect(empty.dispatched()).toEqual(["session.timeline"])
    // A store that throws reads as empty, which does not match.
    const badStore = fakeTerminal(list, { store: () => { throw new Error("boom") } })
    await createJumper(badStore.deps).jump(SESSION, id(2), 2)
    expect(badStore.dispatched()).toEqual(["session.timeline"])
    // Dispatch and toast that throw: the promises still resolve, and a failed jump is not pushed.
    const broken = fakeTerminal(list, { dispatch: () => { throw new Error("boom") }, toast: () => { throw new Error("boom") } })
    const jumper = createJumper(broken.deps)
    await expect(jumper.jump(SESSION, id(2), 2)).resolves.toBeUndefined()
    await expect(jumper.back(SESSION)).resolves.toBeUndefined()
    // A burst that fails halfway is not pushed: back after it forgets only the jump before.
    let failing = false
    const halfway = fakeTerminal(list)
    const logged = halfway.deps.dispatch
    const partial = createJumper({ ...halfway.deps, dispatch: (command) => { if (failing && command === "session.message.user.previous") throw new Error("boom"); logged(command) } })
    await partial.jump(SESSION, id(3), 3)
    failing = true
    await partial.jump(SESSION, id(9), 9)
    failing = false
    halfway.log.length = 0
    await partial.back(SESSION)
    expect(halfway.dispatched()).toEqual(["session.last"])
    const noisy = fakeTerminal(list, { loadAll: () => undefined, toast: () => { throw new Error("boom") } })
    await expect(createJumper(noisy.deps).jump(SESSION, id(2), 2)).resolves.toBeUndefined()
    expect(noisy.dispatched()).toEqual(["session.timeline"])
    const recorded = problems()
    for (const part of ["tui.jump.load", "tui.jump.store", "tui.jump.dispatch", "tui.jump.toast"]) expect(recorded.get(part)).toBe("Error: failed")
  })

  test("asks for the model of the session it jumps in", async () => {
    const list = users(10)
    const asked: string[] = []
    const { deps, dispatched } = fakeTerminal(list, { model: (sessionID) => (asked.push(sessionID), sessionID === SESSION ? model(list) : undefined) })
    const jumper = createJumper(deps)
    await jumper.jump(SESSION, id(7), 7)
    expect(asked).toEqual([SESSION])
    expect(dispatched()).toEqual(["session.messages_last_user", ...previous(3)])
    await jumper.jump(SESSION, id(9), 9)
    await jumper.back(SESSION)
    expect(dispatched().slice(-4)).toEqual(["session.messages_last_user", ...previous(3)])
    expect(asked.length).toBeGreaterThan(2)
    expect(new Set(asked)).toEqual(new Set([SESSION]))
  })

  test("a session switch while loading dispatches nothing in the other session", async () => {
    const list = users(10)
    let routed = SESSION
    const loads: (() => void)[] = []
    const { log, deps } = fakeTerminal(list, {
      model: (sessionID) => (sessionID === SESSION ? model(list) : undefined),
      routed: () => routed,
      loadAll: () => new Promise<void>((resolve) => void loads.push(resolve)),
    })
    const jumper = createJumper(deps)
    const jump = jumper.jump(SESSION, id(4), 4)
    routed = "ses_other"
    loads[0]!()
    await jump
    // No steps, no timeline, no toast: the other session is left as it is.
    expect(log).toEqual([])
    // Back in the session, the jump was not pushed: ↩ goes to the end.
    routed = SESSION
    await jumper.back(SESSION)
    expect(log).toEqual(["session.last"])
    // A routed() that throws dispatches nothing either.
    const broken = fakeTerminal(list, { routed: () => { throw new Error("boom") } })
    await createJumper(broken.deps).jump(SESSION, id(4), 4)
    expect(broken.dispatched()).toEqual([])
  })
})

describe("targetOf", () => {
  const m = model(users(230, { 5: { text: "", files: 1 } }))
  test("a whole number from 1 to the count", () => {
    expect(targetOf(m, "1")).toEqual({ id: id(1), number: 1 })
    expect(targetOf(m, " 50 ")).toEqual({ id: id(50), number: 50 })
    expect(targetOf(m, "#230")).toEqual({ id: id(230), number: 230 })
    // An attachment-only message is a target: the jump opens Jump to message for it.
    expect(targetOf(m, "5")).toEqual({ id: id(5), number: 5 })
  })
  test("anything else is no target", () => {
    for (const input of ["0", "231", "-3", "1.5", "7a", "", "  ", "seven", "1e2", "0x10", undefined, "9".repeat(30)]) expect(targetOf(m, input), String(input)).toBeUndefined()
    expect(targetOf(model([]), "1")).toBeUndefined()
  })
})
