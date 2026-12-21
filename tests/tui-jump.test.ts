import { describe, expect, test } from "vitest"
import { problems } from "../src/guard"
import { buildModel } from "../src/model/build"
import type { Model, PendingInput, UserInput } from "../src/model/types"
import { createJumper, morePages, planJump, SETTLE_FALLBACK_MS, targetOf, type JumpDeps, type StoreMessage } from "../src/tui/jump"
import { QUIET_MS, SETTLE_LIMIT_MS, TICK_MS, whenQuiet, type Timers } from "../src/tui/settle"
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
    mode: () => "base",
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

/** Lets the jumper run up to its next wait. */
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** A settle signal the test resolves: each call is one wait. */
function settleSignal() {
  const waits: (() => void)[] = []
  return {
    waits,
    settled: () => new Promise<void>((resolve) => void waits.push(resolve)),
    async release(index = waits.length - 1) {
      waits[index]!()
      await flush()
    },
  }
}

describe("createJumper: wait for the terminal before the jump, never dispatch into a dialog", () => {
  test("pages were missing: it waits for the terminal to settle, then dispatches once", async () => {
    const list = users(10)
    const signal = settleSignal()
    const { log, deps } = fakeTerminal(list, { more: () => true, settled: signal.settled })
    const jump = createJumper(deps).jump(SESSION, id(7), 7)
    await flush()
    expect(log).toEqual(["loadAll"])
    expect(signal.waits).toHaveLength(1)
    await signal.release()
    await jump
    expect(log).toEqual(["loadAll", "session.messages_last_user", ...previous(3)])
    // Never a second dispatch.
    await flush()
    await flush()
    expect(log).toEqual(["loadAll", "session.messages_last_user", ...previous(3)])
    expect(signal.waits).toHaveLength(1)
  })

  test("no page missing: it dispatches at once, without waiting", async () => {
    const list = users(10)
    let asked = 0
    const { log, deps } = fakeTerminal(list, { more: () => false, settled: () => (asked++, new Promise<void>(() => {})), delay: () => new Promise<void>(() => {}) })
    await createJumper(deps).jump(SESSION, id(7), 7)
    expect(log).toEqual(["loadAll", "session.messages_last_user", ...previous(3)])
    expect(asked).toBe(0)
  })

  test("a terminal that can't say whether pages are missing waits as if they were", async () => {
    const list = users(10)
    for (const more of [undefined, () => undefined, () => { throw new Error("boom") }]) {
      const signal = settleSignal()
      const { log, deps } = fakeTerminal(list, { more, settled: signal.settled })
      const jump = createJumper(deps).jump(SESSION, id(7), 7)
      await flush()
      expect(log).toEqual(["loadAll"])
      await signal.release()
      await jump
      expect(log).toEqual(["loadAll", "session.messages_last_user", ...previous(3)])
    }
  })

  test("without a settle signal it waits once, a fixed time, then dispatches once", async () => {
    const list = users(10)
    const delays: { ms: number; resolve: () => void }[] = []
    const { log, deps } = fakeTerminal(list, { more: () => true, settled: () => undefined, delay: (ms) => new Promise<void>((resolve) => void delays.push({ ms, resolve })) })
    const jump = createJumper(deps).jump(SESSION, id(7), 7)
    await flush()
    expect(delays.map((delay) => delay.ms)).toEqual([SETTLE_FALLBACK_MS])
    expect(SETTLE_FALLBACK_MS).toBe(1000)
    expect(log).toEqual(["loadAll"])
    delays[0]!.resolve()
    await jump
    await flush()
    expect(log).toEqual(["loadAll", "session.messages_last_user", ...previous(3)])
    expect(delays).toHaveLength(1)
  })

  test("the steps are planned on the store as it is after the wait", async () => {
    let list = users(10)
    const signal = settleSignal()
    const { deps, dispatched } = fakeTerminal(list, { model: () => model(list), store: () => store(list), more: () => true, settled: signal.settled })
    const jump = createJumper(deps).jump(SESSION, id(7), 7)
    await flush()
    // A message arrives meanwhile: 7 is now 4 steps from the last.
    list = users(11)
    await signal.release()
    await jump
    expect(dispatched()).toEqual(["session.messages_last_user", ...previous(4)])
  })

  test("a mode change during the load or the wait drops the jump: no dispatch, no Jump to message, no toast", async () => {
    const list = users(10)
    let mode = "base"
    // During the load.
    const loads: (() => void)[] = []
    const a = fakeTerminal(list, { mode: () => mode, loadAll: () => new Promise<void>((resolve) => void loads.push(resolve)) })
    const jumper = createJumper(a.deps)
    const first = jumper.jump(SESSION, id(4), 4)
    mode = "modal"
    loads[0]!()
    await first
    expect(a.log).toEqual([])
    // Not pushed: back in the plain view, ↩ goes to the end.
    mode = "base"
    await jumper.back(SESSION)
    expect(a.log).toEqual(["session.last"])
    // A jump that would open Jump to message is dropped the same way.
    mode = "base"
    const refused = fakeTerminal(list, { mode: () => mode, store: () => store(list.slice(-3)), loadAll: () => new Promise<void>((resolve) => void loads.push(resolve)) })
    const second = createJumper(refused.deps).jump(SESSION, id(2), 2)
    mode = "modal"
    loads[1]!()
    await second
    expect(refused.log).toEqual([])
    // During the wait.
    mode = "base"
    const signal = settleSignal()
    const b = fakeTerminal(list, { mode: () => mode, more: () => true, settled: signal.settled })
    const third = createJumper(b.deps).jump(SESSION, id(7), 7)
    await flush()
    mode = "modal"
    await signal.release()
    await third
    expect(b.log).toEqual(["loadAll"])
  })

  test("a mode that can't be read drops the jump", async () => {
    const list = users(10)
    const { log, deps } = fakeTerminal(list, { mode: () => { throw new Error("boom") } })
    await createJumper(deps).jump(SESSION, id(7), 7)
    expect(log).toEqual([])
    // Readable at the start, not at the dispatch.
    let calls = 0
    const later = fakeTerminal(list, { mode: () => { if (++calls > 1) throw new Error("boom"); return "base" } })
    await createJumper(later.deps).jump(SESSION, id(7), 7)
    expect(later.dispatched()).toEqual([])
    expect(problems().get("tui.jump.mode")).toBe("Error: failed")
  })

  test("a newer jump, a ↩ or a session switch during the wait drops the older jump", async () => {
    const list = users(10)
    // A newer jump.
    const newer = settleSignal()
    const a = fakeTerminal(list, { more: () => true, settled: newer.settled })
    const jumper = createJumper(a.deps)
    const first = jumper.jump(SESSION, id(3), 3)
    await flush()
    const second = jumper.jump(SESSION, id(8), 8)
    await flush()
    await newer.release(0)
    await first
    expect(a.dispatched()).toEqual([])
    await newer.release(1)
    await second
    expect(a.dispatched()).toEqual(["session.messages_last_user", ...previous(2)])
    // ↩ while the first jump waits: it goes to the end, and the jump never lands.
    const back = settleSignal()
    const b = fakeTerminal(list, { more: () => true, settled: back.settled })
    const other = createJumper(b.deps)
    const waiting = other.jump(SESSION, id(3), 3)
    await flush()
    await other.back(SESSION)
    await back.release(0)
    await waiting
    expect(b.dispatched()).toEqual(["session.last"])
    // A session switch.
    let routed = SESSION
    const away = settleSignal()
    const d = fakeTerminal(list, { routed: () => routed, more: () => true, settled: away.settled })
    const moved = createJumper(d.deps).jump(SESSION, id(3), 3)
    await flush()
    routed = "ses_other"
    await away.release()
    await moved
    expect(d.log).toEqual(["loadAll"])
  })

  test("↩ to a message waits the same way", async () => {
    const list = users(10)
    const signal = settleSignal()
    const { log, deps, dispatched } = fakeTerminal(list, { more: () => true, settled: signal.settled })
    const jumper = createJumper(deps)
    for (const n of [3, 9]) {
      const jump = jumper.jump(SESSION, id(n), n)
      await flush()
      await signal.release()
      await jump
    }
    log.length = 0
    const back = jumper.back(SESSION)
    await flush()
    expect(dispatched()).toEqual([])
    await signal.release()
    await back
    expect(dispatched()).toEqual(["session.messages_last_user", ...previous(7)])
  })

  test("a settle signal or a delay that throws or rejects only ends the wait early", async () => {
    const list = users(10)
    const throwing = fakeTerminal(list, { more: () => true, settled: () => { throw new Error("boom") }, delay: () => Promise.reject(new Error("boom")) })
    await expect(createJumper(throwing.deps).jump(SESSION, id(7), 7)).resolves.toBeUndefined()
    expect(throwing.dispatched()).toEqual(["session.messages_last_user", ...previous(3)])
    const rejecting = fakeTerminal(list, { more: () => true, settled: () => Promise.reject(new Error("boom")) })
    await expect(createJumper(rejecting.deps).jump(SESSION, id(7), 7)).resolves.toBeUndefined()
    expect(rejecting.dispatched()).toEqual(["session.messages_last_user", ...previous(3)])
    expect(problems().get("tui.jump.settle")).toBe("Error: failed")
  })
})

describe("createJumper: a burst that fails, and ↩ to the end", () => {
  test("a burst that fails halfway opens Jump to message once, with its toast (M14)", async () => {
    const list = users(10)
    let previousSeen = 0
    let timelines = 0
    const { log, deps, texts } = fakeTerminal(list)
    const logged = deps.dispatch
    const jumper = createJumper({
      ...deps,
      dispatch: (command) => {
        if (command === "session.message.user.previous" && ++previousSeen === 2) throw new Error("boom")
        if (command === "session.timeline" && ++timelines > 0) throw new Error("boom again")
        logged(command)
      },
    })
    await jumper.jump(SESSION, id(5), 5)
    // Jump to message was tried once (it failed too), and the toast says so.
    expect(timelines).toBe(1)
    expect(log).toEqual(["loadAll", "session.messages_last_user", ...previous(1), `toast ${texts.t("tui.jump.timeline", { number: texts.number(5) })}`])
    // Not pushed: ↩ goes to the end.
    log.length = 0
    await jumper.back(SESSION)
    expect(log).toEqual(["session.last"])
  })

  test("the Jump to message after a failed burst opens only in the jump's input mode", async () => {
    const list = users(10)
    let mode = "base"
    const { log, deps } = fakeTerminal(list, { mode: () => mode })
    const logged = deps.dispatch
    // The failing step opened a dialog.
    const jumper = createJumper({ ...deps, dispatch: (command) => { if (command === "session.message.user.previous") { mode = "modal"; throw new Error("boom") } logged(command) } })
    await jumper.jump(SESSION, id(5), 5)
    expect(log).toEqual(["loadAll", "session.messages_last_user"])
  })

  test("↩ to the end dispatches only while the input mode is readable and unchanged", async () => {
    const list = users(10)
    // Unreadable.
    const unreadable = fakeTerminal(list, { mode: () => { throw new Error("boom") } })
    await createJumper(unreadable.deps).back(SESSION)
    expect(unreadable.log).toEqual([])
    // Changed between the start and the dispatch.
    const reads = ["base", "modal"]
    const changed = fakeTerminal(list, { mode: () => reads.shift() ?? "modal" })
    await createJumper(changed.deps).back(SESSION)
    expect(changed.log).toEqual([])
    // Unchanged.
    const plain = fakeTerminal(list)
    await createJumper(plain.deps).back(SESSION)
    expect(plain.log).toEqual(["session.last"])
  })

  test("↩ to the end still drops an older jump that waits", async () => {
    const list = users(10)
    const signal = settleSignal()
    const { deps, dispatched } = fakeTerminal(list, { more: () => true, settled: signal.settled })
    const jumper = createJumper(deps)
    const waiting = jumper.jump(SESSION, id(3), 3)
    await flush()
    await jumper.back(SESSION)
    await signal.release()
    await waiting
    expect(dispatched()).toEqual(["session.last"])
  })
})

describe("morePages", () => {
  test("the store's answer when it is a boolean", () => {
    const asked: unknown[] = []
    const message = { more(this: unknown, sessionID: string) { asked.push([this, sessionID]); return true } }
    expect(morePages(message, SESSION)).toBe(true)
    expect(asked).toEqual([[message, SESSION]])
    expect(morePages({ more: () => false }, SESSION)).toBe(false)
  })

  test("anything else is unknown, which a jump counts as missing", () => {
    for (const answer of [undefined, null, 0, 1, "", "false", "true", {}, Promise.resolve(false)])
      expect(morePages({ more: () => answer }, SESSION), String(answer)).toBeUndefined()
    for (const message of [undefined, null, {}, { more: true }, "message", 42]) expect(morePages(message, SESSION)).toBeUndefined()
  })

  test("a throw is left to the jump's guard, which counts it as missing", () => {
    expect(() => morePages({ more: () => { throw new Error("boom") } }, SESSION)).toThrow("boom")
  })
})

describe("whenQuiet", () => {
  /** A clock and timers the test moves by hand. */
  function clock() {
    let now = 0
    const timers: { at: number; fn: () => void }[] = []
    const timer: Timers = {
      now: () => now,
      setTimeout: (fn, ms) => void timers.push({ at: now + ms, fn }),
    }
    const advance = (ms: number) => {
      const end = now + ms
      for (;;) {
        timers.sort((a, b) => a.at - b.at)
        const next = timers[0]
        if (next === undefined || next.at > end) break
        timers.shift()
        now = next.at
        next.fn()
      }
      now = end
    }
    return { timer, advance }
  }

  test("resolves once no new frame has been drawn for the quiet time", async () => {
    const { timer, advance } = clock()
    let frame = 1
    let done = false
    void whenQuiet(() => frame, timer)!.then(() => void (done = true))
    // Frames for 300 ms, then none.
    for (let ms = 0; ms < 300; ms += 20) {
      frame++
      advance(20)
    }
    await flush()
    expect(done).toBe(false)
    advance(QUIET_MS + TICK_MS)
    await flush()
    expect(done).toBe(true)
  })

  test("resolves at the limit when frames never stop", async () => {
    const { timer, advance } = clock()
    let frame = 1
    let done = false
    void whenQuiet(() => frame, timer)!.then(() => void (done = true))
    for (let ms = 0; ms < SETTLE_LIMIT_MS - 50; ms += 10) {
      frame++
      advance(10)
    }
    await flush()
    expect(done).toBe(false)
    for (let ms = 0; ms < 100; ms += 10) {
      frame++
      advance(10)
    }
    await flush()
    expect(done).toBe(true)
  })

  test("no frame number to read: no signal; a read that throws later ends the wait", async () => {
    const { timer, advance } = clock()
    expect(whenQuiet(() => undefined, timer)).toBeUndefined()
    expect(whenQuiet(() => { throw new Error("boom") }, timer)).toBeUndefined()
    let fail = false
    let done = false
    void whenQuiet(() => {
      if (fail) throw new Error("boom")
      return 1
    }, timer)!.then(() => void (done = true))
    fail = true
    advance(TICK_MS)
    await flush()
    expect(done).toBe(true)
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
