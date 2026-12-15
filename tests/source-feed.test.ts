import { createRoot, createSignal } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { createSessionFeed, type SessionFeed } from "../src/source/feed"
import type { ListInput } from "../src/source/fetch"
import { assistant, compaction, fakeSession, settle, user, type FakeSession } from "./fixtures/server"

const turns = (count: number, prefix = "msg_u") => Array.from({ length: count }, (_, index) => [user(`${prefix}${String(index + 1).padStart(3, "0")}`, index * 10), assistant(`msg_a${prefix}${index}`, index * 10 + 1)]).flat()

/** A lister whose requests stay pending until released. */
function gate() {
  const waiting: { input: ListInput; signal?: AbortSignal; resolve(value: any): void; reject(error: Error): void }[] = []
  return {
    waiting,
    list: (input: ListInput, options?: { signal?: AbortSignal }) => new Promise<any>((resolve, reject) => waiting.push({ input, signal: options?.signal, resolve, reject })),
  }
}

let dispose: (() => void) | undefined
function mount(initial: FakeSession | undefined) {
  let feed!: SessionFeed
  let setCurrent!: (value: FakeSession | undefined) => void
  createRoot((stop) => {
    dispose = stop
    const [current, set] = createSignal<FakeSession | undefined>(initial)
    setCurrent = set
    feed = createSessionFeed(() => current()?.session)
  })
  return { feed, show: (value: FakeSession | undefined) => setCurrent(value) }
}
afterEach(() => {
  dispose?.()
  dispose = undefined
  vi.useRealTimers()
})

test("is idle without a session", () => {
  const { feed } = mount(undefined)
  expect(feed.status()).toBe("idle")
  expect(feed.model()).toBeUndefined()
})

test("no model until the whole list has arrived", async () => {
  const pending = gate()
  const fake = fakeSession("ses_1", turns(60), { window: 10, lister: pending })
  const { feed } = mount(fake)
  await settle()
  expect(feed.status()).toBe("loading")
  expect(feed.model()).toBeUndefined()
  const users = turns(60).filter((message) => message.type === "user").toReversed()
  for (const request of pending.waiting.splice(0)) request.resolve({ data: request.input.type === "user" ? users : [], cursor: {} })
  await settle()
  expect(feed.status()).toBe("ready")
  expect(feed.model()!.count).toBe(60)
  expect(feed.model()!.numbers.get("msg_u060")).toBe(60)
})

test("uses the live list alone when there is no older history", async () => {
  const fake = fakeSession("ses_1", turns(4))
  const { feed } = mount(fake)
  await settle()
  expect(feed.status()).toBe("ready")
  expect(feed.model()!.count).toBe(4)
  expect(fake.calls).toHaveLength(0)
})

test("loadedOrder lists every loaded message in order", async () => {
  const fake = fakeSession("ses_1", turns(2))
  const { feed } = mount(fake)
  await settle()
  expect(feed.loadedOrder()).toEqual(["msg_u001", "msg_amsg_u0", "msg_u002", "msg_amsg_u1"])
})

test("switching session aborts the fetch and never shows the old session's model", async () => {
  const pending = gate()
  const first = fakeSession("ses_1", turns(60, "msg_x"), { window: 10, lister: pending })
  const second = fakeSession("ses_2", turns(2, "msg_y"))
  const { feed, show } = mount(first)
  await settle()
  const requests = pending.waiting.splice(0)
  show(second)
  await settle()
  expect(requests.every((request) => request.signal?.aborted)).toBe(true)
  expect([...feed.model()!.numbers.keys()]).toEqual(["msg_y001", "msg_y002"])
  for (const request of requests) request.resolve({ data: turns(60, "msg_x").filter((message) => message.type === "user").toReversed(), cursor: {} })
  await settle()
  expect([...feed.model()!.numbers.keys()]).toEqual(["msg_y001", "msg_y002"])
})

test("a committed revert hides the numbers and fetches again", async () => {
  const transcript = turns(60)
  const fake = fakeSession("ses_1", transcript, { window: 10 })
  const { feed } = mount(fake)
  await settle()
  expect(feed.model()!.count).toBe(60)
  const before = fake.calls.length
  transcript.splice(100)
  fake.setLive(transcript.slice(-10))
  fake.emit("session.revert.committed", { sessionID: "ses_1", to: "msg_u051" })
  expect(feed.model()).toBeUndefined()
  await settle()
  expect(fake.calls.length).toBeGreaterThan(before)
  expect(feed.model()!.count).toBe(50)
})

test("a revert committed in another session changes nothing", async () => {
  const fake = fakeSession("ses_1", turns(60), { window: 10 })
  const { feed } = mount(fake)
  await settle()
  const before = fake.calls.length
  fake.emit("session.revert.committed", { sessionID: "ses_other", to: "msg_1" })
  await settle()
  expect(fake.calls.length).toBe(before)
  expect(feed.model()!.count).toBe(60)
})

test("a failed fetch reports error and retries after 2 s", async () => {
  vi.useFakeTimers()
  let fail = true
  const transcript = turns(60)
  const users = transcript.filter((message) => message.type === "user").toReversed()
  const lister = { list: async (input: ListInput) => (fail ? Promise.reject(new Error("offline")) : { data: input.type === "user" ? users : [], cursor: {} }) }
  const fake = fakeSession("ses_1", transcript, { window: 10, lister })
  const { feed } = mount(fake)
  await settle()
  expect(feed.status()).toBe("error")
  expect(feed.model()).toBeUndefined()
  fail = false
  await vi.advanceTimersByTimeAsync(1900)
  expect(feed.status()).toBe("error")
  await vi.advanceTimersByTimeAsync(200)
  await settle()
  expect(feed.status()).toBe("ready")
  expect(feed.model()!.count).toBe(60)
})

test("retry fetches at once after an error", async () => {
  let fail = true
  const transcript = turns(60)
  const users = transcript.filter((message) => message.type === "user").toReversed()
  const lister = { list: async (input: ListInput) => (fail ? Promise.reject(new Error("offline")) : { data: input.type === "user" ? users : [], cursor: {} }) }
  const { feed } = mount(fakeSession("ses_1", transcript, { window: 10, lister }))
  await settle()
  expect(feed.status()).toBe("error")
  fail = false
  feed.retry()
  await settle()
  expect(feed.status()).toBe("ready")
})

test("reconnecting to the server fetches again", async () => {
  const fake = fakeSession("ses_1", turns(60), { window: 10 })
  mount(fake)
  await settle()
  const before = fake.calls.length
  fake.setConnected(false)
  await settle()
  fake.setConnected(true)
  await settle()
  expect(fake.calls.length).toBeGreaterThan(before)
})

test("a prompt delivered after the fetch is appended with the next number", async () => {
  const transcript = turns(60)
  const fake = fakeSession("ses_1", transcript, { window: 10 })
  const { feed } = mount(fake)
  await settle()
  fake.setLive([...transcript.slice(-10), user("msg_new", 9999, "one more")])
  expect(feed.model()!.count).toBe(61)
  expect(feed.model()!.numbers.get("msg_new")).toBe(61)
})

test("a prompt still in the inbox is pending, not numbered", async () => {
  const transcript = turns(3)
  const fake = fakeSession("ses_1", transcript)
  const { feed } = mount(fake)
  await settle()
  fake.setLive([...transcript, user("msg_wait", 500, "while busy")])
  fake.setPending([{ id: "msg_wait", type: "user", delivery: "steer", payload: { text: "while busy" }, time: { created: 500 } }, { id: "msg_cmp", type: "compaction", delivery: "queue" }])
  expect(feed.model()!.count).toBe(3)
  expect(feed.model()!.items.at(-1)).toEqual({ kind: "pending", id: "msg_wait", delivery: "steer", preview: "while busy" })
})

test("a staged revert hides messages and clearing it brings them back", async () => {
  const fake = fakeSession("ses_1", turns(5))
  const { feed } = mount(fake)
  await settle()
  fake.setInfo({ id: "ses_1", revert: { messageID: "msg_u004" } })
  expect(feed.model()!.count).toBe(3)
  fake.setInfo({ id: "ses_1" })
  expect(feed.model()!.count).toBe(5)
})

test("a subagent session has an empty model", async () => {
  const fake = fakeSession("ses_child", turns(3))
  fake.setInfo({ id: "ses_child", parentID: "ses_parent" })
  const { feed } = mount(fake)
  await settle()
  expect(feed.status()).toBe("ready")
  expect(feed.model()!.count).toBe(0)
})

test("a compaction from the live list is placed between its prompts", async () => {
  const transcript = [user("msg_1", 10), assistant("msg_a1", 11), compaction("msg_c", 20), user("msg_2", 30)]
  const { feed } = mount(fakeSession("ses_1", transcript))
  await settle()
  expect(feed.model()!.items.map((item) => item.kind)).toEqual(["waypoint", "compaction", "waypoint"])
})

test("an older compaction comes from the server when history is not fully loaded", async () => {
  const transcript = [...turns(3), compaction("msg_c", 25), ...turns(40, "msg_v").map((message) => ({ ...message, time: { created: message.time.created + 1000 } }))]
  const { feed } = mount(fakeSession("ses_1", transcript, { window: 10 }))
  await settle()
  const kinds = feed.model()!.items.map((item) => item.kind)
  expect(kinds.indexOf("compaction")).toBe(3)
  expect(feed.model()!.count).toBe(43)
})

test("coming back to a session shows its list at once when its tail is still loaded", async () => {
  const first = fakeSession("ses_1", turns(60, "msg_x"), { window: 10 })
  const second = fakeSession("ses_2", turns(2, "msg_y"))
  const { feed, show } = mount(first)
  await settle()
  show(second)
  await settle()
  show(first)
  expect(feed.status()).toBe("ready")
  expect(feed.model()!.count).toBe(60)
})

test("a remembered list is not trusted when its tail is no longer loaded", async () => {
  const transcript = turns(60, "msg_x")
  const first = fakeSession("ses_1", transcript, { window: 10 })
  const second = fakeSession("ses_2", turns(2, "msg_y"))
  const { feed, show } = mount(first)
  await settle()
  show(second)
  await settle()
  transcript.push(...turns(30, "msg_z").map((message) => ({ ...message, time: { created: message.time.created + 5000 } })))
  first.setLive(transcript.slice(-10))
  show(first)
  expect(feed.model()).toBeUndefined()
  await settle()
  expect(feed.model()!.count).toBe(90)
})

test("the model keeps its identity while a reply streams in", async () => {
  const transcript = turns(3)
  const fake = fakeSession("ses_1", transcript)
  const { feed } = mount(fake)
  await settle()
  const before = feed.model()
  fake.setLive([...transcript, assistant("msg_stream", 9000)])
  expect(feed.model()).toBe(before)
  fake.setLive([...transcript, assistant("msg_stream", 9000), user("msg_next", 9100)])
  expect(feed.model()).not.toBe(before)
  expect(feed.model()!.count).toBe(4)
})

test("existing lists every message of the user, also hidden and pending ones", async () => {
  const transcript = turns(4)
  const fake = fakeSession("ses_1", transcript)
  const { feed } = mount(fake)
  await settle()
  fake.setInfo({ id: "ses_1", revert: { messageID: "msg_u003" } })
  fake.setLive([...transcript, user("msg_wait", 500)])
  fake.setPending([{ id: "msg_wait", type: "user", delivery: "queue", payload: { text: "x" } }])
  expect(feed.model()!.count).toBe(2)
  expect([...feed.existing()!].sort()).toEqual(["msg_u001", "msg_u002", "msg_u003", "msg_u004", "msg_wait"])
})

test("existing is undefined until the list is whole", async () => {
  const pending = gate()
  const { feed } = mount(fakeSession("ses_1", turns(60), { window: 10, lister: pending }))
  await settle()
  expect(feed.existing()).toBeUndefined()
})

test("a server object that throws gives no model, not an exception", async () => {
  const fake = fakeSession("ses_1", turns(3))
  const { feed } = mount(fake)
  await settle()
  fake.session.server.data.session.get = () => {
    throw new Error("changed in a release")
  }
  fake.setLive([...turns(3), user("msg_more", 900)])
  expect(() => feed.model()).not.toThrow()
  expect(feed.model()).toBeUndefined()
  expect(feed.existing()).toBeUndefined()
})

test("a remembered list does not count as existing until it has been fetched again", async () => {
  const pending = gate()
  const transcript = turns(60, "msg_x")
  const first = fakeSession("ses_1", transcript, { window: 10 })
  const second = fakeSession("ses_2", turns(2, "msg_y"))
  const { feed, show } = mount(first)
  await settle()
  expect(feed.existing()!.size).toBe(60)
  show(second)
  await settle()
  first.session.server.client.message.list = pending.list
  show(first)
  expect(feed.model()!.count).toBe(60)
  expect(feed.existing()).toBeUndefined()
  await settle()
  expect(feed.existing()).toBeUndefined()
  const users = transcript.filter((message) => message.type === "user").toReversed()
  for (const request of pending.waiting.splice(0)) request.resolve({ data: request.input.type === "user" ? users : [], cursor: {} })
  await settle()
  expect(feed.existing()!.size).toBe(60)
})

test("after a reconnect, a list whose newest message is no longer loaded is hidden until fetched again", async () => {
  const transcript = turns(60)
  const fake = fakeSession("ses_1", transcript, { window: 10 })
  const { feed } = mount(fake)
  await settle()
  expect(feed.model()!.count).toBe(60)
  fake.setConnected(false)
  await settle()
  // While offline another client rewound and sent more than a page of new prompts.
  transcript.splice(100)
  transcript.push(...turns(30, "msg_z").map((message) => ({ ...message, time: { created: message.time.created + 5000 } })))
  fake.setLive(transcript.slice(-10))
  fake.setConnected(true)
  expect(feed.model()).toBeUndefined()
  expect(feed.existing()).toBeUndefined()
  await settle()
  expect(feed.model()!.count).toBe(80)
  expect(feed.existing()!.size).toBe(80)
})

test("after a reconnect, a list that is still trusted stays shown but does not count as existing until fetched", async () => {
  const pending = gate()
  const transcript = turns(60)
  const fake = fakeSession("ses_1", transcript, { window: 10 })
  const { feed } = mount(fake)
  await settle()
  fake.setConnected(false)
  await settle()
  fake.session.server.client.message.list = pending.list
  fake.setConnected(true)
  await settle()
  expect(feed.model()!.count).toBe(60)
  expect(feed.existing()).toBeUndefined()
})

test("an app object that throws while a session is set up gives no list, not an exception", async () => {
  const fake = fakeSession("ses_1", turns(60), { window: 10 })
  fake.session.server.data.on = () => {
    throw new Error("changed in a release")
  }
  let feed: SessionFeed | undefined
  expect(() => (feed = mount(fake).feed)).not.toThrow()
  await settle()
  expect(() => feed!.model()).not.toThrow()
})
