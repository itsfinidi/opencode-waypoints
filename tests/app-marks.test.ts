import { expect, test } from "vitest"
import { createMarkStore } from "../src/app/marks"
import { startWindow } from "../src/app/window"
import { markKey } from "../src/model/marks"
import { msgID, rootSession, transcript, unreachable } from "./fixtures/api"
import { fakeCtx, fakeStore, session } from "./fixtures/ctx"
import { byKey, node } from "./fixtures/ui"

const SESSION = "ses_sampleA000000000000000"
const OTHER = "ses_sampleB000000000000000"
const HERE = markKey("local", SESSION)

const storeOf = (fake: ReturnType<typeof fakeCtx>) => fake.store as unknown as StoreService
const book = (fake: ReturnType<typeof fakeCtx>) => fake.store.data.get("marks") as { sessions: Record<string, Record<string, string>> } | undefined

test("marks survive a reload of the store", () => {
  const data = new Map<string, unknown>()
  const first = createMarkStore(fakeStore(data) as unknown as StoreService)
  first.set(HERE, msgID(2), "green")
  first.set(HERE, msgID(3), "blue")
  first.set(HERE, msgID(3), undefined)
  const again = createMarkStore(fakeStore(data) as unknown as StoreService)
  expect(again.of(HERE).marks).toEqual({ [msgID(2)]: "green" })
})

test("a stored value that is not a book reads as no marks and is not overwritten by reading", () => {
  const data = new Map<string, unknown>([["marks", { sessions: { [HERE]: { [msgID(1)]: "pink", "bad id!": "red" } } }]])
  const marks = createMarkStore(fakeStore(data) as unknown as StoreService)
  expect(marks.of(HERE).marks).toEqual({})
  expect(data.get("marks")).toEqual({ sessions: { [HERE]: { [msgID(1)]: "pink", "bad id!": "red" } } })
})

/** A window with marks on messages 1 and 2 of `SESSION`, of which only 1 to `count` exist. */
function marked(count: number) {
  const fake = fakeCtx()
  const marks = createMarkStore(storeOf(fake))
  marks.set(HERE, msgID(1), "red")
  marks.set(HERE, msgID(2), "green")
  marks.set(HERE, "msg_gone000000000000000000", "blue")
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(count), inbox: [] })
  return fake
}

test("marks pruned only on ready", async () => {
  const fake = marked(2)
  const failing = fake.server.RequestAsync.getMockImplementation()!
  fake.server.RequestAsync.mockImplementation(async (_method, path) => ({ text: "", ...unreachable(path) }))
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  // Loading, then failed: nothing is pruned from a list that is not there.
  expect(Object.keys(book(fake)!.sessions[HERE]!)).toHaveLength(3)
  await fake.clock.flush()
  expect(Object.keys(book(fake)!.sessions[HERE]!)).toHaveLength(3)
  fake.server.RequestAsync.mockImplementation(failing)
  await fake.clock.advance(1)
  expect(book(fake)!.sessions[HERE]).toEqual({ [msgID(1)]: "red", [msgID(2)]: "green" })
})

test("gone drops the session's marks, but only for a session that was shown", async () => {
  const fake = marked(2)
  const kept = markKey("local", OTHER)
  createMarkStore(storeOf(fake)).set(kept, msgID(1), "purple")
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(Object.keys(book(fake)!.sessions)).toHaveLength(2)
  fake.server.sessions.clear()
  fake.events.emit({ type: "session.execution.succeeded", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(1)
  expect(book(fake)!.sessions).toEqual({ [kept]: { [msgID(1)]: "purple" } })
})

test("a session the server does not have yet keeps its marks and is read once it is there", async () => {
  const fake = marked(2)
  const here = fake.server.sessions.get(`local/${SESSION}`)!
  fake.server.sessions.clear()
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(Object.keys(book(fake)!.sessions)).toContain(markKey("local", SESSION))
  fake.server.sessions.set(`local/${SESSION}`, here)
  fake.events.emit({ type: "session.inbox.enqueued", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(0.5)
  expect(fake.render("strip", { sessionId: SESSION, height: 823, width: 1400 })).not.toBeNull()
})

test("a 404 on the message list alone keeps the marks", async () => {
  // The details say the session is there: a missing or renamed list route is a failure.
  const fake = marked(2)
  const serve = fake.server.RequestAsync.getMockImplementation()!
  fake.server.RequestAsync.mockImplementation(async (method, path, body, options) =>
    path.includes("/message") ? { text: "", ok: false, status: 0, error: `GET ${path}: Session not found: ${SESSION}: http status: 404` } : serve(method, path, body, options),
  )
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.advance(5)
  expect(Object.keys(book(fake)!.sessions[HERE]!)).toHaveLength(3)
})

test("a 404 of the details that is not the server's not-found keeps the marks", async () => {
  const fake = marked(2)
  const serve = fake.server.RequestAsync.getMockImplementation()!
  fake.server.RequestAsync.mockImplementation(async (method, path, body, options) =>
    path === `/api/session/${SESSION}` ? { text: "", ok: false, status: 0, error: `GET ${path}: Not Found: http status: 404` } : serve(method, path, body, options),
  )
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.advance(5)
  expect(Object.keys(book(fake)!.sessions[HERE]!)).toHaveLength(3)
})

test("marks of another server's session with the same id are untouched", async () => {
  const fake = marked(2)
  const remote = markKey("plugin:two", SESSION)
  createMarkStore(storeOf(fake)).set(remote, msgID(9), "orange")
  // The same id on the second server has only one message: its own marks are pruned, the local ones stay.
  fake.server.put("plugin:two", SESSION, { data: rootSession(SESSION), messages: transcript(1), inbox: [] })
  createMarkStore(storeOf(fake)).set(remote, msgID(1), "red")
  fake.route(session(SESSION, "plugin:two"))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(book(fake)!.sessions[remote]).toEqual({ [msgID(1)]: "red" })
  expect(Object.keys(book(fake)!.sessions[HERE]!)).toHaveLength(3)
  expect(fake.server.paths.every((each) => each.server === "plugin:two")).toBe(true)
})

test("a right click marks and unmarks through the menu", async () => {
  const fake = marked(3)
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  const props = { sessionId: SESSION, height: 823, width: 1400 }
  const square = (root: unknown) => byKey(node(root), `sq:${msgID(3)}`)!
  fake.services.Menu.OpenAsync.mockResolvedValueOnce("mark:purple")
  square(fake.render("strip", props)).props.onContextMenu({ kind: "press", x: 1383, y: 456 })
  await fake.clock.flush()
  const spec = fake.services.Menu.OpenAsync.mock.calls[0]![0] as { x: number; y: number; items: { id?: string; title?: string; enabled?: boolean; kind?: string; children?: { id: string }[] }[] }
  expect(spec.x).toBe(1383)
  expect(spec.y).toBe(456)
  expect(spec.items[0]).toMatchObject({ title: "Message #3", enabled: false })
  expect(spec.items[1]).toMatchObject({ kind: "separator" })
  expect(spec.items[2]!.title).toBe("Mark")
  expect(spec.items[2]!.children!.map((child) => child.id)).toEqual(["mark:red", "mark:orange", "mark:green", "mark:blue", "mark:purple"])
  expect(spec.items[3]).toMatchObject({ id: "unmark", title: "Remove mark" })
  expect(book(fake)!.sessions[HERE]![msgID(3)]).toBe("purple")
  expect(square(fake.render("strip", props)).props.fill).toBe("#8e4ec6")
  fake.services.Menu.OpenAsync.mockResolvedValueOnce("unmark")
  square(fake.render("strip", props)).props.onContextMenu({ kind: "press", x: 1, y: 2 })
  await fake.clock.flush()
  expect(book(fake)!.sessions[HERE]![msgID(3)]).toBeUndefined()
})
