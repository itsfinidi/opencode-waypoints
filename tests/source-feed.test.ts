import { expect, test } from "vitest"
import { createFeed, type FeedState } from "../src/source/feed"
import type { SessionFacts } from "../src/source/facts"
import { maxPages, SessionGone, SourceFailure, type Request } from "../src/source/messages"
import { assistant, compaction, gone, messageServer, msgID, transcript, unreachable, user } from "./fixtures/api"

const A = "ses_sampleA000000000000000"
const B = "ses_sampleB000000000000000"
const PLAIN: SessionFacts = { child: false, pending: [] }

/** Lets every answer that is already due reach the feed. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** A `delay` that waits until the test fires it. */
function clock() {
  const timers: { seconds: number; fn: () => void; cancelled: boolean; fired: boolean }[] = []
  const delay = (seconds: number, fn: () => void) => {
    const timer = { seconds, fn, cancelled: false, fired: false }
    timers.push(timer)
    return { cancel: () => void (timer.cancelled = true) }
  }
  const pending = () => timers.filter((timer) => !timer.cancelled && !timer.fired)
  const fire = () => {
    for (const timer of pending()) {
      timer.fired = true
      timer.fn()
    }
  }
  return { delay, timers, pending, fire }
}

/** A request whose answers wait until the test releases them. */
function held(serve: Request) {
  const calls: { path: string; released: boolean; release: () => void }[] = []
  const request: Request = (path) =>
    new Promise((resolve) => {
      const call = { path, released: false, release: () => ((call.released = true), resolve(serve(path))) }
      calls.push(call)
    })
  const waiting = (session?: string) => calls.filter((call) => !call.released && (session === undefined || call.path.includes(session)))
  /** Answers every request of `session` (all if omitted), page after page, until none is left. */
  const drain = async (session?: string) => {
    await settle()
    for (let list = waiting(session); list.length > 0; list = waiting(session)) {
      for (const call of list) call.release()
      await settle()
    }
  }
  return { request, calls, waiting, drain }
}

function setup(options: { request?: Request; facts?: (sessionID: string) => Promise<SessionFacts | undefined> } = {}) {
  const time = clock()
  let now = 1000
  const factCalls: string[] = []
  const feed = createFeed({
    request: options.request ?? messageServer(A, () => transcript(3)).request,
    facts: (sessionID) => (factCalls.push(sessionID), options.facts ? options.facts(sessionID) : Promise.resolve(PLAIN)),
    delay: time.delay,
    now: () => ++now,
  })
  const seen: FeedState[] = []
  feed.onChange(() => seen.push(feed.state()))
  return { feed, time, seen, factCalls }
}

/** The requests for the list of questions: one per page, whatever else a fetch asks for. */
const questions = (paths: readonly string[]) => paths.filter((path) => path.includes("type=user"))

const ready = (state: FeedState) => {
  if (state.status !== "ready") throw new Error(`Expected a ready state, got ${state.status}`)
  return state
}

test("feed ignores a list that arrives after the session changed", async () => {
  const listA = transcript(3)
  const listB = [user(msgID(1, "B"), 1797521844324, "Sample B"), assistant(msgID(1, "C"), 1797521844334)]
  const servers = { [A]: messageServer(A, () => listA), [B]: messageServer(B, () => listB) }
  const server = held((path) => (path.includes(A) ? servers[A] : servers[B]).request(path))
  const { feed, seen } = setup({ request: server.request })

  feed.open(A)
  expect(feed.state()).toEqual({ status: "loading", sessionID: A })
  await settle()
  feed.open(B)
  expect(feed.state()).toEqual({ status: "loading", sessionID: B })
  await server.drain(A)
  expect(feed.state()).toEqual({ status: "loading", sessionID: B })

  await server.drain(B)
  const state = ready(feed.state())
  expect(state.sessionID).toBe(B)
  expect(state.model.count).toBe(1)
  expect([...state.existing]).toEqual([msgID(1, "B")])
  expect(seen.map((item) => `${item.status} ${"sessionID" in item ? item.sessionID : ""}`)).toEqual([`loading ${A}`, `loading ${B}`, `ready ${B}`])
})

test("feed ignores facts that arrive after the session changed", async () => {
  const servers = { [A]: messageServer(A, () => transcript(3)), [B]: messageServer(B, () => transcript(2)) }
  const answers: Record<string, (facts: SessionFacts | undefined) => void> = {}
  const { feed } = setup({
    request: (path) => (path.includes(A) ? servers[A] : servers[B]).request(path),
    facts: (sessionID) => new Promise((resolve) => (answers[sessionID] = resolve)),
  })
  feed.open(A)
  await settle()
  feed.open(B)
  answers[A]!(PLAIN)
  await settle()
  expect(feed.state()).toEqual({ status: "loading", sessionID: B })
  answers[B]!({ child: true, pending: [] })
  await settle()
  expect(ready(feed.state()).model.count).toBe(0)
})

test("ready carries the model and the id of every question", async () => {
  const list = transcript(2)
  const { feed } = setup({ request: messageServer(A, () => list).request })
  feed.open(A)
  await settle()
  const state = ready(feed.state())
  expect(state.model.count).toBe(2)
  expect("answers" in state).toBe(false)
  // Marks are only ever on questions: they are what marks are pruned against.
  expect([...state.existing]).toEqual([msgID(1), msgID(2)])
  expect(state.loadedAt).toBe(1001)
})

test("the feed never downloads a reply: it asks only for questions and compactions", async () => {
  // A session's replies can weigh tens of megabytes, more than the app lets a plugin hold.
  const server = messageServer(A, () => transcript(450))
  const { feed } = setup({ request: server.request })
  feed.open(A)
  await settle()
  expect(ready(feed.state()).model.count).toBe(450)
  const lists = server.paths.filter((path) => path.includes("/message?"))
  expect(lists.length).toBeGreaterThan(0)
  for (const path of lists) expect(path).toMatch(/&type=(user|compaction)(&|$)/)
  expect(lists.some((path) => path.includes("type=user"))).toBe(true)
  expect(lists.some((path) => path.includes("type=compaction"))).toBe(true)
})

test("a compaction between two questions keeps its place with the two lists", async () => {
  const list = transcript(4)
  list.splice(6, 0, compaction(msgID(2, "c"), 1797521845500))
  const { feed } = setup({ request: messageServer(A, () => list).request })
  feed.open(A)
  await settle()
  const kinds = ready(feed.state()).model.items.map((item) => (item.kind === "waypoint" ? item.number : item.kind))
  expect(kinds).toEqual([1, 2, "compaction", 3, 4])
})

test("a failing list of compactions fails the session like a failing list of questions", async () => {
  const server = messageServer(A, () => transcript(3))
  const { feed } = setup({ request: async (path) => (path.includes("type=compaction") ? unreachable(path) : server.request(path)) })
  feed.open(A)
  await settle()
  expect(feed.state()).toMatchObject({ status: "failed", sessionID: A, cause: "list" })
})

test("refresh coalesces a burst", async () => {
  const server = messageServer(A, () => transcript(3))
  const { feed, time, factCalls } = setup({ request: server.request })
  feed.open(A)
  await settle()
  expect(questions(server.paths)).toHaveLength(1)
  for (let call = 0; call < 10; call++) feed.refresh()
  expect(time.pending().map((timer) => timer.seconds)).toEqual([0.3])
  time.fire()
  await settle()
  expect(questions(server.paths)).toHaveLength(2)
  expect(factCalls).toEqual([A, A])
  expect(time.pending()).toEqual([])
})

test("refresh keeps working after the first one", async () => {
  let list = transcript(1)
  const server = messageServer(A, () => list)
  const { feed, time } = setup({ request: server.request })
  feed.open(A)
  await settle()
  list = transcript(2)
  feed.refresh()
  time.fire()
  await settle()
  expect(questions(server.paths)).toHaveLength(2)
  expect(ready(feed.state()).model.count).toBe(2)

  list = transcript(3)
  feed.refresh()
  expect(time.pending().map((timer) => timer.seconds)).toEqual([0.3])
  time.fire()
  await settle()
  expect(questions(server.paths)).toHaveLength(3)
  expect(ready(feed.state()).model.count).toBe(3)
})

test("a refresh during a fetch fetches once more after it", async () => {
  let list = transcript(1)
  const server = held(messageServer(A, () => list).request)
  const { feed, time } = setup({ request: server.request })
  feed.open(A)
  await settle()
  list = transcript(2)
  feed.refresh()
  feed.refresh()
  time.fire()
  await settle()
  expect(questions(server.calls.map((call) => call.path))).toHaveLength(1)
  await server.drain()
  expect(questions(server.calls.map((call) => call.path))).toHaveLength(2)
  expect(ready(feed.state()).model.count).toBe(2)
})

test("ready stays shown during a refresh", async () => {
  let list = transcript(1)
  const server = held(messageServer(A, () => list).request)
  const { feed, time, seen } = setup({ request: server.request })
  feed.open(A)
  await server.drain()
  const shown = ready(feed.state())
  const changes = seen.length

  list = transcript(2)
  feed.refresh()
  time.fire()
  await settle()
  expect(questions(server.waiting().map((call) => call.path))).toHaveLength(1)
  expect(feed.state()).toBe(shown)
  expect(seen).toHaveLength(changes)

  await server.drain()
  expect(ready(feed.state()).model.count).toBe(2)
  expect(ready(feed.state()).loadedAt).toBeGreaterThan(shown.loadedAt)
})

test("failed refresh keeps marks and hides numbers", async () => {
  const server = messageServer(A, () => transcript(3))
  let down = false
  const { feed, time } = setup({ request: (path) => (down ? Promise.resolve(unreachable(path)) : server.request(path)) })
  feed.open(A)
  await settle()
  ready(feed.state())
  down = true
  feed.refresh()
  time.fire()
  await settle()
  expect(feed.state()).toEqual({ status: "failed", sessionID: A, cause: "list", retryIn: 1 })
  expect("existing" in feed.state()).toBe(false)
})

test("a list that fails half-way is a failure, never a partial ready", async () => {
  // 450 questions: 3 pages; the second one fails.
  const server = messageServer(A, () => transcript(450))
  const { feed } = setup({ request: (path) => (path.includes("cursor=") ? Promise.resolve(unreachable(path)) : server.request(path)) })
  feed.open(A)
  await settle()
  expect(feed.state()).toEqual({ status: "failed", sessionID: A, cause: "list", retryIn: 1 })
})

test("retries back off 1 2 4 8 16 30 30", async () => {
  const paths: string[] = []
  const { feed, time } = setup({ request: async (path) => (paths.push(path), unreachable(path)) })
  feed.open(A)
  await settle()
  const waits: number[] = []
  for (let attempt = 0; attempt < 7; attempt++) {
    const state = feed.state()
    if (state.status !== "failed") throw new Error(`Expected a failed state, got ${state.status}`)
    expect(time.pending().map((timer) => timer.seconds)).toEqual([state.retryIn])
    waits.push(state.retryIn!)
    time.fire()
    await settle()
  }
  expect(waits).toEqual([1, 2, 4, 8, 16, 30, 30])
  expect(questions(paths)).toHaveLength(8)
})

test("backoff starts over after a success", async () => {
  const server = messageServer(A, () => transcript(1))
  let down = true
  const { feed, time } = setup({ request: (path) => (down ? Promise.resolve(unreachable(path)) : server.request(path)) })
  feed.open(A)
  await settle()
  time.fire()
  await settle()
  expect(feed.state()).toMatchObject({ status: "failed", retryIn: 2 })
  down = false
  time.fire()
  await settle()
  ready(feed.state())
  down = true
  feed.refresh()
  time.fire()
  await settle()
  expect(feed.state()).toEqual({ status: "failed", sessionID: A, cause: "list", retryIn: 1 })
})

test("a refresh while failed waits for the retry", async () => {
  const paths: string[] = []
  const { feed, time } = setup({ request: async (path) => (paths.push(path), unreachable(path)) })
  feed.open(A)
  await settle()
  feed.refresh()
  expect(time.pending().map((timer) => timer.seconds)).toEqual([1])
  expect(questions(paths)).toHaveLength(1)
})

test("a 404 on the message list alone is a failure, not gone", async () => {
  // The details answer: the session is there. A missing or renamed list route proves nothing.
  const { feed, time } = setup({ request: async (path) => gone(path, A) })
  feed.open(A)
  await settle()
  expect(feed.state()).toMatchObject({ status: "failed", sessionID: A, retryIn: 1 })
  expect(time.pending().map((timer) => timer.seconds)).toEqual([1])
})

test("a session not found after it was shown is gone, with no retry", async () => {
  let there = true
  const { feed, time } = setup({ facts: async (sessionID) => (there ? PLAIN : Promise.reject(new SessionGone(sessionID))) })
  feed.open(A)
  await settle()
  expect(feed.state().status).toBe("ready")
  there = false
  feed.refresh()
  time.fire()
  await settle()
  expect(feed.state()).toEqual({ status: "gone", sessionID: A })
  expect(time.pending()).toEqual([])
  feed.refresh()
  expect(time.pending()).toEqual([])
})

test("a session not found before it was ever shown is not there yet: it retries, and a refresh reads it at once", async () => {
  // OpenCode routes a new session before its server has it: "Session not found" until the first message.
  let there = false
  const { feed, time } = setup({ facts: async (sessionID) => (there ? PLAIN : Promise.reject(new SessionGone(sessionID))) })
  feed.open(A)
  await settle()
  expect(feed.state()).toEqual({ status: "failed", sessionID: A, cause: "missing", retryIn: 1 })
  expect(time.pending().map((timer) => timer.seconds)).toEqual([1])
  there = true
  // The first message's event: read now, not when the retry falls due.
  feed.refresh()
  const coalesce = time.pending().find((timer) => timer.seconds !== 1)!
  coalesce.fired = true
  coalesce.fn()
  await settle()
  expect(feed.state().status).toBe("ready")
  expect(time.pending()).toEqual([])
})

test("facts undefined is a failure", async () => {
  const { feed, time } = setup({ facts: async () => undefined })
  feed.open(A)
  await settle()
  expect(feed.state()).toEqual({ status: "failed", sessionID: A, cause: "facts", retryIn: 1 })
  expect(time.pending().map((timer) => timer.seconds)).toEqual([1])
})

test("facts that reject or throw are a failure", async () => {
  const rejecting = setup({ facts: async () => Promise.reject(new Error("boom")) })
  rejecting.feed.open(A)
  const throwing = setup({
    facts: () => {
      throw new Error("boom")
    },
  })
  throwing.feed.open(A)
  await settle()
  expect(rejecting.feed.state()).toEqual({ status: "failed", sessionID: A, cause: "facts", retryIn: 1 })
  expect(throwing.feed.state()).toEqual({ status: "failed", sessionID: A, cause: "facts", retryIn: 1 })
})

test("open cancels the timers of the session before", async () => {
  const { feed, time } = setup({ request: async (path) => (path.includes(A) ? unreachable(path) : messageServer(B, () => transcript(1)).request(path)) })
  feed.open(A)
  await settle()
  expect(time.pending()).toHaveLength(1)
  feed.open(B)
  expect(time.pending()).toEqual([])
  await settle()
  expect(ready(feed.state()).sessionID).toBe(B)
  feed.refresh()
  feed.open(undefined)
  expect(feed.state()).toEqual({ status: "idle" })
  expect(time.pending()).toEqual([])
})

test("open with the same session keeps what is shown", async () => {
  const server = messageServer(A, () => transcript(1))
  const { feed } = setup({ request: server.request })
  feed.open(A)
  await settle()
  const shown = feed.state()
  feed.open(A)
  await settle()
  expect(feed.state()).toBe(shown)
  expect(questions(server.paths)).toHaveLength(1)
})

test("close cancels timers and ignores answers", async () => {
  const server = held(messageServer(A, () => transcript(1)).request)
  const { feed, time, seen } = setup({ request: server.request })
  feed.open(A)
  await settle()
  feed.refresh()
  const changes = seen.length
  feed.close()
  expect(time.pending()).toEqual([])
  await server.drain()
  expect(feed.state()).toEqual({ status: "idle" })
  expect(seen).toHaveLength(changes)

  const failing = setup({ request: async (path) => unreachable(path) })
  failing.feed.open(A)
  await settle()
  expect(failing.time.pending()).toHaveLength(1)
  failing.feed.close()
  expect(failing.time.pending()).toEqual([])
  failing.feed.open(B)
  expect(failing.feed.state()).toEqual({ status: "idle" })
})

test("listeners never see an exception", async () => {
  const { feed } = setup()
  const heard: string[] = []
  feed.onChange(() => {
    throw new Error("listener")
  })
  const stop = feed.onChange(() => heard.push(feed.state().status))
  expect(() => feed.open(A)).not.toThrow()
  await settle()
  expect(heard).toEqual(["loading", "ready"])
  stop()
  feed.open(undefined)
  expect(heard).toEqual(["loading", "ready"])
})

test("every request of a generation goes to the server it was opened with", async () => {
  const time = clock()
  const routes: (string | undefined)[] = []
  const factRoutes: (string | undefined)[] = []
  const list = messageServer(A, () => transcript(3)).request
  const feed = createFeed({
    request: (path, route) => (routes.push(route), list(path)),
    facts: (_sessionID, route) => (factRoutes.push(route), Promise.resolve(PLAIN)),
    delay: time.delay,
    now: () => 1,
  })
  feed.open(A, "plugin:one")
  await settle()
  feed.refresh()
  time.fire()
  await settle()
  expect(routes.length).toBeGreaterThan(1)
  expect(new Set([...routes, ...factRoutes])).toEqual(new Set(["plugin:one"]))
  // The same id on another server is another session: it starts over.
  feed.open(A, "plugin:two")
  expect(feed.state()).toEqual({ status: "loading", sessionID: A })
  routes.length = factRoutes.length = 0
  await settle()
  expect(ready(feed.state()).sessionID).toBe(A)
  expect(new Set([...routes, ...factRoutes])).toEqual(new Set(["plugin:two"]))
})

test("each failure names its cause, a fixed word and never the server's text", async () => {
  const page = (data: unknown[], next?: unknown) => ({ ok: true, status: 200, json: { data, cursor: next === undefined ? {} : { next } } })
  const cases: [string, Parameters<typeof setup>[0]][] = [
    ["list", { request: async (path) => unreachable(path) }],
    ["shape", { request: async () => ({ ok: true, status: 200, json: { data: "Sample" } }) }],
    ["pages", { request: async () => page([user(msgID(1), 1)], "same") }],
    ["pages", { request: async (path) => (path.includes("cursor=") ? page([], "more") : page([user(msgID(1), 1)], "more")) }],
    ["facts", { facts: async () => Promise.reject(new SourceFailure("facts", "GET /api/session: Sample error")) }],
    ["shape", { facts: async () => Promise.reject(new SourceFailure("shape", "Sample")) }],
    ["facts", { facts: async () => undefined }],
  ]
  for (const [cause, options] of cases) {
    const { feed } = setup(options)
    feed.open(A)
    await settle()
    await settle()
    expect(feed.state(), cause).toMatchObject({ status: "failed", sessionID: A, cause })
  }
})

test("too many pages is a failure that waits for the next refresh instead of retrying", async () => {
  // A list of questions that never ends; there are no compactions.
  let calls = 0
  const request: Request = async (path) =>
    path.includes("type=compaction") ? { ok: true, status: 200, json: { data: [], cursor: { previous: "p" } } } : (calls++, { ok: true, status: 200, json: { data: [user(msgID(calls), calls)], cursor: { next: `c${calls}` } } })
  const { feed, time } = setup({ request })
  feed.open(A)
  for (let round = 0; round < 5; round++) await settle()
  expect(feed.state()).toEqual({ status: "failed", sessionID: A, cause: "too-many" })
  expect(calls).toBe(maxPages("user"))
  expect(time.pending()).toEqual([])
  // An event-driven refresh still runs, once.
  feed.refresh()
  expect(time.pending().map((timer) => timer.seconds)).toEqual([0.3])
  time.fire()
  for (let round = 0; round < 5; round++) await settle()
  expect(calls).toBe(2 * maxPages("user"))
  expect(feed.state()).toEqual({ status: "failed", sessionID: A, cause: "too-many" })
  expect(time.pending()).toEqual([])
})

test("ready lets marks on the inbox's prompts stay", async () => {
  const queued = msgID(9, "q")
  const { feed } = setup({ facts: async () => ({ child: false, pending: [{ id: queued, delivery: "queue", text: "Sample queued" }] }) })
  feed.open(A)
  await settle()
  expect(ready(feed.state()).existing.has(queued)).toBe(true)
})
