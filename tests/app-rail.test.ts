import { beforeEach, expect, test, vi } from "vitest"
import { problems } from "../src/app/guard"
import { startWindow } from "../src/app/window"
import * as build from "../src/model/build"
import * as window from "../src/model/window"
import * as messages from "../src/source/messages"
import { assistant, childSession, msgID, rootSession, transcript, user } from "./fixtures/api"
import { fakeCtx, session } from "./fixtures/ctx"
import { byKey, node, walk, type FakeNode } from "./fixtures/ui"

// Spies on what the active-message handler must never do.
vi.mock("../src/model/window", async (original) => {
  const real = await original<typeof import("../src/model/window")>()
  return { ...real, windowItems: vi.fn(real.windowItems) }
})
vi.mock("../src/model/build", async (original) => {
  const real = await original<typeof import("../src/model/build")>()
  return { ...real, buildModel: vi.fn(real.buildModel) }
})
vi.mock("../src/source/messages", async (original) => {
  const real = await original<typeof import("../src/source/messages")>()
  return { ...real, fetchAll: vi.fn(real.fetchAll) }
})

const SESSION = "ses_sampleA000000000000000"
const OTHER = "ses_sampleB000000000000000"
const PROPS = { sessionId: SESSION, height: 823, width: 1400 }

beforeEach(() => {
  vi.mocked(window.windowItems).mockClear()
  vi.mocked(build.buildModel).mockClear()
  vi.mocked(messages.fetchAll).mockClear()
})

/** A window showing `SESSION` with `count` exchanges, loaded. */
async function shown(count: number, data: unknown = rootSession(SESSION)) {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data, messages: transcript(count), inbox: [] })
  fake.server.put("local", OTHER, { data: rootSession(OTHER), messages: transcript(5), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  return fake
}

const draw = (fake: ReturnType<typeof fakeCtx>, props: Record<string, unknown> = PROPS) => fake.render("strip", props) as FakeNode | null
/** The squares and gaps the strip shows, by key. */
const shownKeys = (root: FakeNode | null) => (root ? byKey(root, "list")!.children.map((child) => child.props.key as string) : [])
const square = (n: number) => `sq:${msgID(n)}`

test("nothing drawn without a session", async () => {
  const fake = fakeCtx()
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(draw(fake, { height: 823, width: 1400, server: "sidecar" })).toBeNull()
  // A child tab opened cold: the slot has its id, the app has no routed session.
  expect(draw(fake, PROPS)).toBeNull()
})

test("nothing drawn for a child session", async () => {
  const fake = await shown(5, childSession(SESSION, OTHER))
  expect(draw(fake)).toBeNull()
})

test("nothing drawn before the list is complete", async () => {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(5), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  expect(draw(fake)).toBeNull()
  await fake.clock.flush()
  expect(draw(fake)).not.toBeNull()
})

test("nothing drawn with one message", async () => {
  expect(draw(await shown(1))).toBeNull()
})

test("drawn with two", async () => {
  const fake = await shown(2)
  const root = draw(fake)!
  expect(root.props.w).toBe(34)
  expect(shownKeys(root)).toEqual([square(1), square(2)])
  // Another session's slot, or the setting off, draws nothing.
  expect(draw(fake, { ...PROPS, sessionId: OTHER })).toBeNull()
  fake.store.Value("settings", {}).Set({ strip: false, numbers: true })
  expect(draw(fake)).toBeNull()
})

test("a 30 message session shows 9 slots around the message being read", async () => {
  const fake = await shown(30)
  fake.read(msgID(15, "a"))
  expect(shownKeys(draw(fake))).toEqual([square(1), "gap:head", square(13), square(14), square(15), square(16), square(17), "gap:tail", square(30)])
  expect(byKey(draw(fake)!, square(15))!.props.selected).toBe(true)
})

test("click jumps and shows back", async () => {
  const fake = await shown(30)
  fake.read(msgID(20))
  expect(byKey(draw(fake)!, "back:off")).toBeDefined()
  byKey(draw(fake)!, square(1))!.props.onPress({ kind: "press" })
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenCalledWith(SESSION, msgID(1), { highlight: true })
  const root = draw(fake)!
  expect(byKey(root, "back:on")).toBeDefined()
  expect(byKey(root, square(1))!.props.loop).toBeDefined()
})

test("back returns to the message being read", async () => {
  const fake = await shown(30)
  fake.read(msgID(20, "a"))
  byKey(draw(fake)!, square(1))!.props.onPress({ kind: "press" })
  fake.loadTurns(SESSION, [msgID(1)])
  await fake.clock.advance(1)
  fake.read(msgID(1))
  byKey(draw(fake)!, "back:on")!.props.onPress({ kind: "press" })
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenLastCalledWith(SESSION, msgID(20), { highlight: true })
  expect(byKey(draw(fake)!, "back:off")).toBeDefined()
})

test("a loaded square the app stops one short of: one more scroll, that square selected, and pressing it again adds no way back", async () => {
  // OpenCode Desktop 2.6.1: the first ScrollToMessage on a loaded message reads the reply above it.
  const fake = await shown(30)
  fake.loadTurns(SESSION, Array.from({ length: 30 }, (_, i) => msgID(i + 1)))
  fake.read(msgID(25, "a"))
  let calls = 0
  fake.services.Timeline.ScrollToMessage.mockImplementation((_session: string, message: string) => {
    const number = Number(/msg_0*(\d+)u/.exec(message)![1])
    const reads = ++calls === 1 ? msgID(number - 1, "a") : message
    fake.clock.task.delay(0.1, () => fake.read(reads))
    return true
  })
  byKey(draw(fake)!, square(23))!.props.onPress({ kind: "press" })
  await fake.clock.advance(2)
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenCalledTimes(2)
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenLastCalledWith(SESSION, msgID(23), { highlight: true })
  expect(byKey(draw(fake)!, square(23))!.props.selected).toBe(true)
  // The same square again: already there, nothing to remember.
  byKey(draw(fake)!, square(23))!.props.onPress({ kind: "press" })
  await fake.clock.advance(2)
  byKey(draw(fake)!, "back:on")!.props.onPress({ kind: "press" })
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenLastCalledWith(SESSION, msgID(25), { highlight: true })
  expect(byKey(draw(fake)!, "back:off")).toBeDefined()
})

test("back goes to the end when nothing was being read", async () => {
  const fake = await shown(30)
  byKey(draw(fake)!, square(1))!.props.onPress({ kind: "press" })
  byKey(draw(fake)!, "back:on")!.props.onPress({ kind: "press" })
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenLastCalledWith(SESSION, msgID(30), { highlight: true })
})

test("active message is a map lookup", async () => {
  const fake = await shown(3000)
  draw(fake)
  vi.mocked(window.windowItems).mockClear()
  vi.mocked(build.buildModel).mockClear()
  vi.mocked(messages.fetchAll).mockClear()
  const turns = vi.mocked(fake.services.Timeline.Turns)
  turns.mockClear()
  for (let n = 1; n <= 500; n++) fake.read(msgID(n, n % 2 ? "u" : "a"))
  fake.read(null)
  fake.read("msg_not_in_the_list")
  expect(window.windowItems).not.toHaveBeenCalled()
  expect(build.buildModel).not.toHaveBeenCalled()
  expect(messages.fetchAll).not.toHaveBeenCalled()
  expect(turns).not.toHaveBeenCalled()
  const before = fake.server.paths.length
  fake.read(msgID(2999, "a"))
  expect(fake.server.paths.length).toBe(before)
  expect(byKey(draw(fake)!, square(2999))!.props.selected).toBe(true)
})

test("focus does not follow while hovering", async () => {
  const fake = await shown(30)
  fake.read(msgID(15))
  const around15 = shownKeys(draw(fake))
  byKey(draw(fake)!, "strip")!.props.onHover({ kind: "hover", entered: true })
  fake.read(msgID(25))
  expect(shownKeys(draw(fake))).toEqual(around15)
  // The message being read is still marked when it shows.
  fake.read(msgID(16))
  expect(byKey(draw(fake)!, square(16))!.props.selected).toBe(true)
  byKey(draw(fake)!, "strip")!.props.onHover({ kind: "hover", entered: false })
  fake.read(msgID(24))
  expect(shownKeys(draw(fake))).toContain(square(24))
  expect(shownKeys(draw(fake))).not.toContain(square(15))
})

test("a gap moves the window and the keyboard moves a cursor through every message", async () => {
  const fake = await shown(30)
  fake.read(msgID(15))
  const tail = byKey(draw(fake)!, "gap:tail")!
  tail.props.onPress({ kind: "press" })
  expect(shownKeys(draw(fake))).toContain(square(20))
  const list = () => byKey(draw(fake)!, "list")!
  // The cursor starts at the message being read.
  list().props.onKey({ kind: "key-down", keyName: "ArrowDown" })
  expect(byKey(draw(fake)!, square(16))!.props.outline).toBe("border-focus")
  list().props.onKey({ kind: "key-down", keyName: "End" })
  expect(byKey(draw(fake)!, square(30))!.props.outline).toBe("border-focus")
  list().props.onKey({ kind: "key-down", keyName: "ArrowUp" })
  expect(shownKeys(draw(fake))).toContain(square(29))
  list().props.onKey({ kind: "key-down", keyName: "Home" })
  list().props.onKey({ kind: "key-down", keyName: "ArrowDown" })
  list().props.onKey({ kind: "key-down", keyName: "ArrowDown" })
  list().props.onKey({ kind: "key-down", keyName: "ArrowDown" })
  list().props.onKey({ kind: "key-down", keyName: "ArrowDown" })
  expect(byKey(draw(fake)!, square(5))!.props.outline).toBe("border-focus")
  list().props.onKey({ kind: "key-down", keyName: "Enter" })
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenLastCalledWith(SESSION, msgID(5), { highlight: true })
})

test("a session event refreshes the list; another session's does not", async () => {
  const fake = await shown(3)
  fake.server.sessions.get(`local/${SESSION}`)!.messages.push(user(msgID(4), 1797521900000), assistant(msgID(4, "a"), 1797521900010))
  fake.events.emit({ type: "session.text.delta", data: { sessionID: SESSION }, serverId: "local" })
  fake.events.emit({ type: "session.execution.succeeded", data: { sessionID: OTHER }, serverId: "local" })
  await fake.clock.advance(1)
  expect(shownKeys(draw(fake))).toHaveLength(3)
  fake.events.emit({ type: "session.execution.succeeded", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(1)
  expect(shownKeys(draw(fake))).toHaveLength(4)
  expect(fake.services.Server.OnEvent).toHaveBeenCalledWith("session.", { server: "local" })
})

test("a reconnect reloads the list", async () => {
  const fake = await shown(3)
  const before = fake.server.paths.length
  fake.services.Server.Connected.emit(true)
  await fake.clock.flush()
  expect(fake.server.paths.length).toBeGreaterThan(before)
  expect(shownKeys(draw(fake))).toHaveLength(3)
})

test("a throwing Timeline service hides the strip and is reported", async () => {
  const fake = fakeCtx({ broken: ["Timeline"] })
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(5), inbox: [] })
  fake.route(session(SESSION))
  expect(() => startWindow(fake.ctx, fake.host)).not.toThrow()
  await fake.clock.flush()
  expect(draw(fake)).toBeNull()
  expect([...problems().keys()].some((part) => part.startsWith("rail"))).toBe(true)
  expect([...problems().values()].join(" ")).not.toContain("Sample question")
})

test("a render that throws hides the strip and is reported", async () => {
  const fake = await shown(5)
  vi.mocked(window.windowItems).mockImplementationOnce(() => {
    throw new Error("Sample question")
  })
  expect(draw(fake)).toBeNull()
  expect(problems().get("rail.render")).toBe("Error: failed")
  expect(walk(draw(fake)!).length).toBeGreaterThan(1)
})
