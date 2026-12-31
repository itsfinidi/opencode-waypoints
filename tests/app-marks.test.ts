import { expect, test } from "vitest"
import { createMarkStore } from "../src/app/marks"
import { startWindow } from "../src/app/window"
import { markKey } from "../src/model/marks"
import { inboxItem, msgID, rootSession, transcript, unreachable } from "./fixtures/api"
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

test("a name stays with its mark through a new colour and a restart, and goes with the mark", () => {
  const data = new Map<string, unknown>()
  const marks = createMarkStore(fakeStore(data) as unknown as StoreService)
  marks.set(HERE, msgID(2), "green")
  expect(marks.setName(HERE, msgID(2), " Decision:\nuse SQLite ")).toBe(true)
  marks.set(HERE, msgID(2), "red")
  const again = createMarkStore(fakeStore(data) as unknown as StoreService)
  expect(again.names(HERE)).toEqual({ [msgID(2)]: "Decision: use SQLite" })
  // The colours are stored as before: a version without names reads them as they are.
  expect(data.get("marks")).toEqual({ version: 1, sessions: { [HERE]: { [msgID(2)]: "red" } } })
  again.set(HERE, msgID(2), undefined)
  expect(again.names(HERE)).toEqual({})
  again.set(HERE, msgID(2), "blue")
  expect(again.names(HERE)).toEqual({})
})

test("only a marked message takes a name, and a mark made anew starts without an old one", () => {
  const data = new Map<string, unknown>([["names", { version: 1, sessions: { [HERE]: { [msgID(1)]: "Left behind" } } }]])
  const marks = createMarkStore(fakeStore(data) as unknown as StoreService)
  expect(marks.setName(HERE, msgID(2), "Decision")).toBe(false)
  expect(marks.names(HERE)[msgID(2)]).toBeUndefined()
  marks.set(HERE, msgID(1), "red")
  expect(marks.names(HERE)).toEqual({})
})

test("a complete list drops a name left without its mark, as an older version leaves it", () => {
  const data = new Map<string, unknown>()
  const marks = createMarkStore(fakeStore(data) as unknown as StoreService)
  marks.set(HERE, msgID(1), "red")
  marks.setName(HERE, msgID(1), "Decision")
  // 0.6.1 removes the mark and knows nothing of its name.
  data.set("marks", { version: 1, sessions: {} })
  const again = createMarkStore(fakeStore(data) as unknown as StoreService)
  again.prune(HERE, new Set([msgID(1)]))
  expect(again.names(HERE)).toEqual({})
})

test("a names store that fails leaves the colours working", () => {
  const store = fakeStore()
  const value = store.Value.bind(store)
  store.Value = (name, fallback) => {
    if (name === "names") throw new Error("no such store")
    return value(name, fallback)
  }
  const marks = createMarkStore(store as unknown as StoreService)
  marks.set(HERE, msgID(1), "red")
  expect(marks.of(HERE).marks).toEqual({ [msgID(1)]: "red" })
  expect(marks.names(HERE)).toEqual({})
  expect(marks.setName(HERE, msgID(1), "Decision")).toBe(false)
  marks.prune(HERE, new Set([msgID(2)]))
  expect(marks.of(HERE).marks).toEqual({})
})

test("an empty list, as after rewinding to the start, keeps marks and names", () => {
  const marks = createMarkStore(fakeStore() as unknown as StoreService)
  marks.set(HERE, msgID(1), "red")
  marks.setName(HERE, msgID(1), "Decision")
  marks.prune(HERE, new Set())
  expect(marks.of(HERE).marks).toEqual({ [msgID(1)]: "red" })
  expect(marks.names(HERE)).toEqual({ [msgID(1)]: "Decision" })
})

test("names go with the messages and the sessions that are gone, and listeners hear every change", () => {
  const data = new Map<string, unknown>()
  const marks = createMarkStore(fakeStore(data) as unknown as StoreService)
  const far = markKey("plugin:two", SESSION)
  for (const [key, id] of [[HERE, msgID(1)], [HERE, msgID(2)], [far, msgID(1)]] as const) {
    marks.set(key, id, "red")
    marks.setName(key, id, "Decision")
  }
  let heard = 0
  marks.onChange(() => void heard++)
  marks.setName(HERE, msgID(1), "Another")
  expect(heard).toBe(1)
  expect(marks.names(HERE)[msgID(1)]).toBe("Another")
  marks.prune(HERE, new Set([msgID(2)]))
  expect(marks.names(HERE)).toEqual({ [msgID(2)]: "Decision" })
  marks.drop(HERE)
  expect(marks.names(HERE)).toEqual({})
  expect(marks.names(far)).toEqual({ [msgID(1)]: "Decision" })
})

test("an empty list with a prompt still queued drops nothing either", async () => {
  const fake = marked(2)
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: [], inbox: [inboxItem(msgID(9), SESSION)] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(Object.keys(book(fake)!.sessions[HERE]!)).toHaveLength(3)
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

test("a list with a question that cannot be read removes no mark", async () => {
  const fake = marked(2)
  const [first, ...rest] = transcript(2)
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: [{ ...first, time: {} } as never, ...rest], inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(Object.keys(book(fake)!.sessions[HERE]!)).toHaveLength(3)
})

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
  expect(spec.items[3]).toMatchObject({ id: "name", title: "Add a name…", enabled: false })
  expect(spec.items[4]).toMatchObject({ id: "unmark", title: "Remove mark" })
  expect(book(fake)!.sessions[HERE]![msgID(3)]).toBe("purple")
  expect(square(fake.render("strip", props)).props.fill).toBe("#8e4ec6")
  fake.services.Menu.OpenAsync.mockResolvedValueOnce("unmark")
  square(fake.render("strip", props)).props.onContextMenu({ kind: "press", x: 1, y: 2 })
  await fake.clock.flush()
  expect(book(fake)!.sessions[HERE]![msgID(3)]).toBeUndefined()
})

const PROPS = { sessionId: SESSION, height: 823, width: 1400 }
const squareOf = (fake: ReturnType<typeof fakeCtx>, n: number) => byKey(node(fake.render("strip", PROPS)), `sq:${msgID(n)}`)!
const names = (fake: ReturnType<typeof fakeCtx>) => (fake.store.data.get("names") as { sessions: Record<string, Record<string, string>> } | undefined)?.sessions ?? {}
type Row = { id?: string; title?: string; enabled?: boolean }
const lastMenu = (fake: ReturnType<typeof fakeCtx>) => (fake.services.Menu.OpenAsync.mock.calls.at(-1)![0] as { items: Row[] }).items
/** Right-clicks square `n`, picks the name row and answers its dialog with `answer`. */
async function rename(fake: ReturnType<typeof fakeCtx>, n: number, answer: string | null | (() => string | null)) {
  fake.services.Menu.OpenAsync.mockResolvedValueOnce("name")
  fake.services.Dialog.PromptAsync.mockImplementationOnce(async () => (typeof answer === "function" ? answer() : answer))
  squareOf(fake, n).props.onContextMenu({ kind: "press", x: 1, y: 2 })
  await fake.clock.flush()
}
async function ready() {
  const fake = marked(3)
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  return fake
}

test("a mark is named, renamed and unnamed from its square's menu", async () => {
  const fake = await ready()
  await rename(fake, 1, "  Decision: use SQLite ")
  expect(lastMenu(fake).find((row) => row.id === "name")).toMatchObject({ title: "Add a name…", enabled: true })
  expect(fake.services.Dialog.PromptAsync.mock.calls[0]![0]).toMatchObject({ title: "Name of the mark · Message #1", initial: "", confirmLabel: "Save", cancelLabel: "Cancel" })
  expect(names(fake)[HERE]).toEqual({ [msgID(1)]: "Decision: use SQLite" })
  expect(squareOf(fake, 1).props.label).toBe("Message 1, marked red: Decision: use SQLite")
  // Cancelling, with null or with nothing, keeps it.
  await rename(fake, 1, null)
  await rename(fake, 1, undefined as unknown as null)
  expect(lastMenu(fake).find((row) => row.id === "name")).toMatchObject({ title: "Change the name…" })
  expect(fake.services.Dialog.PromptAsync.mock.calls.at(-1)![0]).toMatchObject({ initial: "Decision: use SQLite" })
  expect(names(fake)[HERE]).toEqual({ [msgID(1)]: "Decision: use SQLite" })
  await rename(fake, 1, "Plan B")
  expect(names(fake)[HERE]).toEqual({ [msgID(1)]: "Plan B" })
  await rename(fake, 1, " ")
  expect(names(fake)[HERE]).toBeUndefined()
  expect(squareOf(fake, 1).props.label).toBe("Message 1, marked red")
  expect(fake.services.Toast.Show).not.toHaveBeenCalled()
})

test("a name goes to the session its dialog was opened on", async () => {
  const fake = await ready()
  fake.server.put("local", OTHER, { data: rootSession(OTHER), messages: transcript(3), inbox: [] })
  await rename(fake, 1, () => (fake.route(session(OTHER)), "Decision"))
  expect(names(fake)).toEqual({ [HERE]: { [msgID(1)]: "Decision" } })
})

test("a mark removed while its dialog is open takes no name, and a notice says so", async () => {
  const fake = await ready()
  await rename(fake, 1, () => (createMarkStore(storeOf(fake)).set(HERE, msgID(1), undefined), "Decision"))
  expect(names(fake)).toEqual({})
  expect(fake.services.Toast.Show.mock.calls).toEqual([[{ title: "Couldn't save the name." }]])
})

test("saving no name on a mark removed meanwhile says nothing: there is nothing left to do", async () => {
  const fake = await ready()
  await rename(fake, 1, () => (createMarkStore(storeOf(fake)).set(HERE, msgID(1), undefined), " "))
  expect(fake.services.Toast.Show).not.toHaveBeenCalled()
})

test("without a dialog the name row is disabled and the rest of the menu works", async () => {
  const fake = fakeCtx({ broken: ["Dialog"] })
  createMarkStore(storeOf(fake)).set(HERE, msgID(1), "red")
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(3), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  fake.services.Menu.OpenAsync.mockResolvedValueOnce("unmark")
  squareOf(fake, 1).props.onContextMenu({ kind: "press", x: 1, y: 2 })
  await fake.clock.flush()
  expect(lastMenu(fake).find((row) => row.id === "name")).toMatchObject({ enabled: false })
  expect(book(fake)!.sessions[HERE]).toBeUndefined()
})
