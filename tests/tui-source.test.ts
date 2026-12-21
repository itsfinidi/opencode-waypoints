import { afterEach, expect, test, vi } from "vitest"
import { fetchAll, PAGE_LIMITS } from "../src/source/messages"
import { createTuiFacts, createTuiFeed, createTuiRequest, eventFor, missingApi, REFRESH_EVENTS } from "../src/tui/source"
import { childSession, compaction, inboxItem, msgID, rootSession, staged, user } from "./fixtures/api"

const SESSION = "ses_sample0000000000000000"
const PARENT = "ses_p"
const running = () => false
const ids = (list: readonly unknown[]) => list.map((message) => (message as { id: string }).id)
const base = (type = "user", id = SESSION) => `/api/session/${id}/message?limit=${PAGE_LIMITS[type as "user"]}&type=${type}`

/** 230 questions, oldest first, served in three pages from the newest back: cursor `a`, then `b`, then none. */
function threePages() {
  const all = Array.from({ length: 230 }, (_, index) => user(msgID(index + 1), 1797521844324 + index * 1000))
  const newestFirst = all.toReversed()
  const pages: Record<string, { data: unknown[]; cursor: { previous?: string | null; next?: string | null } }> = {
    "": { data: newestFirst.slice(0, 100), cursor: { next: "a" } },
    a: { data: newestFirst.slice(100, 200), cursor: { previous: "p", next: "b" } },
    b: { data: newestFirst.slice(200), cursor: { previous: "p", next: null } },
  }
  const inputs: Record<string, unknown>[] = []
  const client = {
    message: {
      async list(input: Record<string, unknown>) {
        inputs.push(input)
        return pages[typeof input.cursor === "string" ? input.cursor : ""]!
      },
    },
  }
  return { all, client, inputs }
}

/** A terminal store as 2.6.6 has it, for one session. */
function fakeData(session: unknown, inbox: unknown[] = [], over: { sync?: () => Promise<void>; pendingSync?: () => Promise<void> } = {}) {
  const calls: string[] = []
  const data = {
    session: {
      get: (id: string) => (calls.push(`get ${id}`), session),
      sync: over.sync ?? (async (id: string) => void calls.push(`sync ${id}`)),
      pending: {
        list: (id: string) => (calls.push(`pending.list ${id}`), inbox),
        sync: over.pendingSync ?? (async (id: string) => void calls.push(`pending.sync ${id}`)),
      },
    },
  }
  return { data, calls }
}

function fullContext() {
  return {
    client: { message: { list: async () => ({ data: [], cursor: {} }) } },
    data: { ...fakeData(rootSession(SESSION)).data, on: () => () => {} },
    storage: { store: () => [{}, async () => {}] },
    ui: { slot: () => () => {} },
    keymap: { layer: () => {}, mode: { current: () => "base" } },
  }
}

afterEach(() => {
  vi.useRealTimers()
})

test("createTuiRequest walks every page of the terminal's client, oldest first", async () => {
  const { all, client, inputs } = threePages()
  const list = await fetchAll(createTuiRequest(client), SESSION, running, "user")
  expect(list).toHaveLength(230)
  expect(ids(list)).toEqual(ids(all))
  expect(inputs).toEqual([
    { sessionID: SESSION, type: "user", limit: PAGE_LIMITS.user },
    { sessionID: SESSION, type: "user", limit: PAGE_LIMITS.user, cursor: "a" },
    { sessionID: SESSION, type: "user", limit: PAGE_LIMITS.user, cursor: "b" },
  ])
  // The server refuses `order` together with a cursor.
  for (const input of inputs) expect(input).not.toHaveProperty("order")
})

test("createTuiRequest passes the type through, and the client's answer as the server's", async () => {
  const inputs: unknown[] = []
  const answer = { data: [compaction(msgID(3, "c"), 3)], cursor: { previous: null, next: null } }
  const client = { message: { list: async (input: unknown) => (inputs.push(input), answer) } }
  expect(await createTuiRequest(client)(base("compaction"))).toEqual({ ok: true, status: 200, json: answer })
  expect(inputs).toEqual([{ sessionID: SESSION, type: "compaction", limit: PAGE_LIMITS.compaction }])
  expect(ids(await fetchAll(createTuiRequest(client), SESSION, running, "compaction"))).toEqual([msgID(3, "c")])
})

test("createTuiRequest decodes the id and the cursor", async () => {
  const inputs: Record<string, unknown>[] = []
  const client = { message: { list: async (input: Record<string, unknown>) => (inputs.push(input), { data: [], cursor: {} }) } }
  const cursor = "eyJpZCI6Im1zZ18xIn0+/="
  await createTuiRequest(client)(`${base()}&cursor=${encodeURIComponent(cursor)}`)
  expect(inputs).toEqual([{ sessionID: SESSION, type: "user", limit: PAGE_LIMITS.user, cursor }])
})

test("createTuiRequest answers ok:false \"unsupported\" without message.list", async () => {
  const unsupported = { ok: false, status: 0, error: "unsupported" }
  for (const client of [{}, undefined, null, "client", { message: {} }, { message: { list: "list" } }]) {
    expect(await createTuiRequest(client)(base())).toEqual(unsupported)
  }
})

test("createTuiRequest answers \"unsupported\" for any other path, and never asks the client", async () => {
  const list = vi.fn(async () => ({ data: [], cursor: {} }))
  const request = createTuiRequest({ message: { list } })
  const paths = [
    `/api/session/${SESSION}`,
    `/api/session/${SESSION}/inbox`,
    `/api/session/${SESSION}/message/${msgID(1)}`,
    `/api/session/${SESSION}/message`,
    `/api/session/${SESSION}/message?limit=20`,
    `/api/session/${SESSION}/message?type=user`,
    `/api/session/${SESSION}/message?limit=20&type=assistant`,
    `/api/session/${SESSION}/message?limit=x&type=user`,
    `/api/session/${SESSION}/message?limit=20&type=user&order=asc`,
    `/api/session/${SESSION}/message?limit=20&type=user&cursor=`,
    `/api/session/${SESSION}/message?limit=20&type=user&cursor=%E0%A4%A`,
    `/api/session/${encodeURIComponent("ses/../x")}/message?limit=20&type=user`,
    `/api/session/${encodeURIComponent('x"]{}')}/message?limit=20&type=user`,
    `/api/session/%E0%A4%A/message?limit=20&type=user`,
    `/api/session//message?limit=20&type=user`,
    `https://example.test/api/session/${SESSION}/message?limit=20&type=user`,
  ]
  for (const path of paths) expect(await request(path)).toEqual({ ok: false, status: 0, error: "unsupported" })
  expect(list).not.toHaveBeenCalled()
})

test("createTuiRequest answers \"failed\", without the server's text, when the client rejects or throws", async () => {
  const secret = "Sample server text: Session not found: ses_sample0000000000000000: http status: 404"
  for (const list of [
    async () => {
      throw new Error(secret)
    },
    () => {
      throw new Error(secret)
    },
    () => Promise.reject(secret),
  ]) {
    const answer = await createTuiRequest({ message: { list } })(base())
    expect(answer).toEqual({ ok: false, status: 0, error: "failed" })
    expect(JSON.stringify(answer)).not.toContain("Sample server text")
  }
})

test("createTuiRequest calls message.list as a method of its object", async () => {
  const message = {
    pages: { data: [], cursor: {} },
    async list(this: { pages: unknown }) {
      return this.pages
    },
  }
  expect(await createTuiRequest({ message })(base())).toEqual({ ok: true, status: 200, json: { data: [], cursor: {} } })
})

test("createTuiFacts syncs the session and its inbox, then reads them", async () => {
  const { data, calls } = fakeData(rootSession(SESSION))
  expect(await createTuiFacts(data)(SESSION)).toEqual({ child: false, pending: [] })
  expect(calls.slice(0, 2).toSorted()).toEqual([`pending.sync ${SESSION}`, `sync ${SESSION}`])
  expect(calls.slice(2).toSorted()).toEqual([`get ${SESSION}`, `pending.list ${SESSION}`])
})

test("createTuiFacts reads a subagent's session", async () => {
  expect((await createTuiFacts(fakeData({ id: SESSION, parentID: PARENT }).data)(SESSION))?.child).toBe(true)
  expect((await createTuiFacts(fakeData(childSession(SESSION, PARENT)).data)(SESSION))?.child).toBe(true)
})

test("createTuiFacts reads the boundary of a staged revert", async () => {
  expect((await createTuiFacts(fakeData({ id: SESSION, revert: { messageID: "msg_9" } }).data)(SESSION))?.revertMessageID).toBe("msg_9")
  expect((await createTuiFacts(fakeData(rootSession(SESSION, { revert: staged(msgID(3)) })).data)(SESSION))?.revertMessageID).toBe(msgID(3))
})

test("createTuiFacts reads the queued prompts of the inbox", async () => {
  const inbox = [{ type: "user", id: "msg_q", delivery: "queue", payload: { text: "x" } }]
  expect((await createTuiFacts(fakeData(rootSession(SESSION), inbox).data)(SESSION))?.pending).toEqual([{ id: "msg_q", delivery: "queue", text: "x" }])
})

test("createTuiFacts reads the 2.6.6 shapes of SessionInfo and SessionInboxInfo", async () => {
  // As `@opencode/client` 2.6.6 types them: a session with every field, an inbox of each kind.
  const session = {
    id: SESSION,
    parentID: PARENT,
    projectID: "sample0project0id",
    cost: 0,
    tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
    time: { created: 1797521844324, updated: 1797521844324 },
    title: "Sample session",
    revert: { messageID: msgID(4), partID: "prt_sample", snapshot: "sample0snapshot", files: [] },
    location: { directory: "/sample/project" },
  }
  const inbox = [
    { ...inboxItem(msgID(8), SESSION, "Sample queued"), payload: { text: "Sample queued", files: [], metadata: {} } },
    inboxItem(msgID(9), SESSION, "Sample steer", "steer"),
    { id: msgID(10), sessionID: SESSION, time: { created: 1 }, type: "synthetic", payload: { text: "Sample synthetic" }, delivery: "queue" },
    { id: msgID(11), sessionID: SESSION, time: { created: 1 }, type: "compaction", payload: {}, delivery: "queue" },
    { id: msgID(12), sessionID: SESSION, time: { created: 1 }, type: "move", payload: {}, delivery: "steer" },
  ]
  expect(await createTuiFacts(fakeData(session, inbox).data)(SESSION)).toEqual({
    child: true,
    revertMessageID: msgID(4),
    pending: [
      { id: msgID(8), delivery: "queue", text: "Sample queued" },
      { id: msgID(9), delivery: "steer", text: "Sample steer" },
    ],
  })
})

test("createTuiFacts gives undefined, never SessionGone, when it cannot read the session", async () => {
  const rejects = async () => {
    throw new Error("Sample server text")
  }
  const throws = () => {
    throw new Error("Sample server text")
  }
  const cases: unknown[] = [
    fakeData(undefined).data,
    fakeData(rootSession(SESSION), [], { sync: rejects }).data,
    fakeData(rootSession(SESSION), [], { pendingSync: rejects }).data,
    fakeData(rootSession(SESSION), [], { sync: throws as () => Promise<void> }).data,
    { session: { get: () => rootSession(SESSION), sync: async () => {} } },
    { session: { get: () => rootSession(SESSION), sync: async () => {}, pending: { list: () => [] } } },
    { session: { get: () => rootSession(SESSION), pending: { list: () => [], sync: async () => {} } } },
    {
      session: {
        get: throws,
        sync: async () => {},
        pending: { list: () => [], sync: async () => {} },
      },
    },
    {},
    undefined,
    null,
  ]
  for (const data of cases) await expect(createTuiFacts(data)(SESSION)).resolves.toBeUndefined()
})

test("createTuiFeed reads a session through the terminal's client and store", async () => {
  const { client, inputs } = threePages()
  const feed = createTuiFeed({ client, data: fakeData(rootSession(SESSION)).data })
  const changed = new Promise<void>((resolve) => feed.onChange(() => feed.state().status !== "loading" && resolve()))
  feed.open(SESSION)
  await changed
  const state = feed.state()
  expect(state.status).toBe("ready")
  if (state.status !== "ready") return
  expect(state.existing.size).toBe(230)
  expect(state.model.count).toBe(230)
  // Questions and compactions, the route ignored.
  expect(new Set(inputs.map((input) => input.type))).toEqual(new Set(["user", "compaction"]))
  feed.close()
})

test("createTuiFeed retries a failure on a timer, and a timer's failure stays inside", async () => {
  vi.useFakeTimers()
  let fail = true
  const client = {
    message: {
      list: async () => {
        if (fail) throw new Error("Sample server text")
        return { data: [], cursor: { next: null } }
      },
    },
  }
  const feed = createTuiFeed({ client, data: fakeData(rootSession(SESSION)).data })
  feed.open(SESSION)
  await vi.advanceTimersByTimeAsync(0)
  expect(feed.state()).toMatchObject({ status: "failed", cause: "list", retryIn: 1 })
  fail = false
  await vi.advanceTimersByTimeAsync(1000)
  expect(feed.state().status).toBe("ready")
  feed.close()
})

test("missingApi is empty for a terminal that has everything", () => {
  expect(missingApi(fullContext())).toEqual([])
})

test("missingApi names what the terminal lacks", () => {
  const on = () => () => {}
  const { data: _data, ...noData } = fullContext()
  const noPending = { ...fullContext(), data: { session: { get: () => undefined, sync: async () => {} }, on } }
  expect(missingApi(noPending)).toEqual(["data.session.pending"])
  expect(missingApi({ ...fullContext(), data: { session: { get: () => undefined, sync: async () => {}, pending: { list: () => [] } }, on } })).toEqual(["data.session.pending"])
  const store = ["data.session.get", "data.session.sync", "data.session.pending", "data.on"]
  expect(missingApi(noData)).toEqual(store)
  expect(missingApi({ ...fullContext(), client: {} })).toEqual(["client.message.list"])
  expect(missingApi({ ...fullContext(), storage: {} })).toEqual(["storage.store"])
  expect(missingApi({ ...fullContext(), ui: { slot: "slot" } })).toEqual(["ui.slot"])
  expect(missingApi({ ...fullContext(), keymap: {} })).toEqual(["keymap.layer", "keymap.mode"])
  // A jump dispatches only into the input mode it started in: without the mode it can't know.
  expect(missingApi({ ...fullContext(), keymap: { layer: () => {} } })).toEqual(["keymap.mode"])
  expect(missingApi({ ...fullContext(), keymap: { layer: () => {}, mode: {} } })).toEqual(["keymap.mode"])
  const everything = ["client.message.list", ...store, "storage.store", "ui.slot", "keymap.layer", "keymap.mode"]
  for (const context of [{}, undefined, null, "context"]) expect(missingApi(context)).toEqual(everything)
})

test("missingApi needs the session's get and sync, which the feed's facts read", () => {
  const full = fullContext()
  const { get: _get, ...noGet } = full.data.session
  const { sync: _sync, ...noSync } = full.data.session
  expect(missingApi({ ...full, data: { ...full.data, session: noGet } })).toEqual(["data.session.get"])
  expect(missingApi({ ...full, data: { ...full.data, session: noSync } })).toEqual(["data.session.sync"])
  const { on: _on, ...noOn } = full.data
  expect(missingApi({ ...full, data: noOn })).toEqual(["data.on"])
})

test("missingApi survives an object whose getters throw", () => {
  const context = {
    ...fullContext(),
    get ui(): unknown {
      throw new Error("Sample getter")
    },
  }
  expect(missingApi(context)).toEqual(["ui.slot"])
})

test("the feed refreshes on the events that change a session's list or inbox, never on its stream", () => {
  expect([...REFRESH_EVENTS].sort()).toEqual([
    "session.compaction.ended",
    "session.compaction.started",
    "session.execution.succeeded",
    "session.inbox.cancelled",
    "session.inbox.delivered",
    "session.inbox.delivery.changed",
    "session.inbox.enqueued",
    "session.revert.cleared",
    "session.revert.committed",
    "session.revert.staged",
  ])
  for (const type of REFRESH_EVENTS) expect(type).not.toMatch(/delta|streamed|text\.|reasoning|tool\.|step\./)
})

test("eventFor reads only the event's own session id", () => {
  expect(eventFor({ type: "session.inbox.enqueued", data: { sessionID: SESSION } }, SESSION)).toBe(true)
  expect(eventFor({ type: "session.inbox.enqueued", data: { sessionID: "ses_other" } }, SESSION)).toBe(false)
  expect(eventFor({ type: "session.inbox.enqueued", data: { sessionID: SESSION } }, undefined)).toBe(false)
  for (const event of [undefined, null, "event", {}, { data: null }, { data: { sessionID: 7 } }]) expect(eventFor(event, SESSION)).toBe(false)
  const throwing = {
    get data(): unknown {
      throw new Error("Sample getter")
    },
  }
  expect(eventFor(throwing, SESSION)).toBe(false)
})
