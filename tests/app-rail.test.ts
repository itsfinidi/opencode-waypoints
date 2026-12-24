import { beforeEach, expect, test, vi } from "vitest"
import { problems } from "../src/guard"
import { startWindow } from "../src/app/window"
import * as build from "../src/model/build"
import * as window from "../src/model/window"
import * as messages from "../src/source/messages"
import { assistant, childSession, compaction, idle, msgID, rootSession, transcript, user } from "./fixtures/api"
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

/** A window showing `SESSION` with `count` exchanges, its list and (unless `loaded` is false) its whole conversation loaded. */
async function shown(count: number, data: unknown = rootSession(SESSION), loaded = true) {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data, messages: transcript(count), inbox: [] })
  fake.server.put("local", OTHER, { data: rootSession(OTHER), messages: transcript(5), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  if (loaded) fake.loadTranscript(SESSION, transcript(count))
  return fake
}

const draw = (fake: ReturnType<typeof fakeCtx>, props: Record<string, unknown> = PROPS) => fake.render("strip", props) as FakeNode | null
/** The squares and gaps the strip shows, by key. */
const shownKeys = (root: FakeNode | null) => (root ? byKey(root, "list")!.children.map((child) => child.props.key as string) : [])
const square = (n: number) => `sq:${msgID(n)}`

test("hover opens only the current preview without reading the session again", async () => {
  const fake = await shown(3)
  const timeline = fake.services.Timeline
  const answer = (text: string) => {
    timeline.Turns.mockReturnValue([{ role: "user", messageId: msgID(1) }, { role: "assistant", messageId: msgID(1, "a"), text, completed: true }])
    timeline.Changed.emit()
  }
  const button = (n: number) => byKey(draw(fake)!, square(n))!
  const tip = (n: number) => walk(button(n)).find((node) => node.type === "tooltip")
  answer("One")
  expect(tip(1)).toBeUndefined()
  button(1).props.onHover({ entered: true })
  expect(walk(button(1)).some((node) => node.content === "One")).toBe(true)
  answer("Updated")
  expect(walk(button(1)).some((node) => node.content === "Updated")).toBe(true)
  const before = timeline.Turns.mock.calls.length
  const requests = fake.server.paths.length
  expect(tip(1)?.props.open).toBe(true)
  button(2).props.onHover({ entered: true })
  button(1).props.onHover({ entered: false })
  expect(tip(1)).toBeUndefined()
  expect(tip(2)?.props.open).toBe(true)
  button(2).props.onHover({ entered: false })
  expect(tip(2)).toBeUndefined()
  button(1).props.onHover({ entered: true })
  expect(tip(1)?.props.open).toBe(true)
  expect(timeline.Turns).toHaveBeenCalledTimes(before)
  expect(fake.server.paths).toHaveLength(requests)
})

test("the square dismisses its preview when the menu takes the pointer without a leave", async () => {
  const fake = await shown(3)
  const target = () => byKey(draw(fake)!, square(2))!
  const preview = () => walk(target()).some((n) => n.type === "tooltip")
  target().props.onHover({ entered: true })
  expect(preview()).toBe(true)
  target().props.onContextMenu({ x: 800, y: 450 })
  expect(fake.services.Menu.OpenAsync).toHaveBeenCalledOnce()
  expect(preview()).toBe(false)
  await fake.clock.flush()
  target().props.onHover({ entered: true })
  expect(preview()).toBe(true)
})

type MenuItem = { id?: string; title?: string; enabled?: boolean; kind?: string }
/** Right-clicks square `n` and returns the rows the strip asked the menu to show. */
async function menuOf(fake: ReturnType<typeof fakeCtx>, n: number) {
  byKey(draw(fake)!, square(n))!.props.onContextMenu({ x: 800, y: 450 })
  await fake.clock.flush()
  return (fake.services.Menu.OpenAsync.mock.calls.at(-1)![0] as { items: MenuItem[] }).items
}

test("the square's menu offers to use its question again, after the mark rows", async () => {
  const fake = await shown(3)
  const items = await menuOf(fake, 2)
  expect(items.map((item) => item.id ?? item.kind)).toEqual(["number", "separator", "mark", "name", "unmark", "separator", "reuse"])
  expect(items.at(-1)).toEqual({ id: "reuse", title: "Use again", enabled: true })
  // Nothing was asked of the server or the composer just to open the menu.
  expect(fake.server.paths.some((each) => /\/message\/msg_/.test(each.path))).toBe(false)
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
})

test("picking Use again on a square inserts its question at the caret, keeping the draft", async () => {
  const fake = await shown(3)
  fake.services.Composer.Text.mockReturnValue("Sample draft")
  fake.services.Menu.OpenAsync.mockResolvedValueOnce("reuse")
  await menuOf(fake, 2)
  expect(fake.services.Composer.InsertText.mock.calls).toEqual([["\nSample question"]])
  expect(fake.services.Composer.Focus).toHaveBeenCalledTimes(1)
  expect(fake.services.Composer.SetText).not.toHaveBeenCalled()
  expect([...problems().keys()].filter((part) => part.startsWith("rail") || part.startsWith("reuse"))).toEqual([])
})

test("Use again picked after the user went to another session inserts nothing", async () => {
  const fake = await shown(3)
  let pick!: (id: string) => void
  fake.services.Menu.OpenAsync.mockImplementationOnce(() => new Promise<string>((resolve) => (pick = resolve)))
  byKey(draw(fake)!, square(2))!.props.onContextMenu({ x: 800, y: 450 })
  await fake.clock.flush()
  // The menu is still open while the window routes to another session.
  fake.route(session(OTHER))
  await fake.clock.flush()
  pick("reuse")
  await fake.clock.flush()
  expect(fake.server.paths.some((each) => /\/message\/msg_/.test(each.path))).toBe(false)
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect(fake.services.Composer.Focus).not.toHaveBeenCalled()
  expect(fake.services.Toast.Show).not.toHaveBeenCalled()
})

test("the square's Use again is disabled without the session's composer", async () => {
  const fake = await shown(3)
  fake.services.Composer.Active.mockReturnValue(false)
  expect((await menuOf(fake, 2)).at(-1)).toEqual({ id: "reuse", title: "Use again", enabled: false })
})

test("the square's Use again leaves attachments behind, and is disabled on an attachment alone", async () => {
  const fake = fakeCtx()
  const at = 1797521844324
  const list = [
    user(msgID(1), at, "Sample question with a file", { files: [{ name: "sample.png" }] }),
    assistant(msgID(1, "a"), at + 10),
    user(msgID(2), at + 1000, "", { files: [{ name: "sample.png" }] }),
    assistant(msgID(2, "a"), at + 1010),
  ]
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: list, inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect((await menuOf(fake, 1)).at(-1)).toEqual({ id: "reuse", title: "Use again (without attachments)", enabled: true })
  expect((await menuOf(fake, 2)).at(-1)).toEqual({ id: "reuse", title: "Use again", enabled: false })
  fake.services.Menu.OpenAsync.mockResolvedValueOnce("reuse")
  await menuOf(fake, 1)
  expect(fake.services.Composer.InsertText.mock.calls).toEqual([["Sample question with a file"]])
})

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

test("reading a reply selects its question once the app has loaded both", async () => {
  const fake = await shown(30, rootSession(SESSION), false)
  const selected = () => walk(draw(fake)!).filter((each) => each.props.selected === true).map((each) => each.props.key)
  fake.read(msgID(15, "a"))
  // Which question reply 15 answers is not known yet: nothing is selected rather than a guess.
  expect(selected()).toEqual([])
  // The app loads the conversation from question 15 on: the strip follows without another read.
  fake.loadTranscript(SESSION, transcript(30).slice(3 * 14))
  expect(selected()).toEqual([square(15)])
  // The app drops what is far from the screen: reply 15 has no known question again.
  fake.loadTranscript(SESSION, transcript(30).slice(3 * 14 + 1))
  expect(selected()).toEqual([])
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

/** Does any node of the drawing come in animated, or slide to its place? */
const moving = (root: FakeNode | null) => (root ? walk(root).some((each) => each.props.enter !== undefined || each.props.layout !== undefined) : false)

test("a message sent now arrives animated, for a moment; switching sessions brings no arrival", async () => {
  const fake = await shown(3)
  expect(moving(draw(fake))).toBe(false)
  fake.server.sessions.get(`local/${SESSION}`)!.messages.push(user(msgID(4), 1797521900000), assistant(msgID(4, "a"), 1797521900010))
  fake.events.emit({ type: "session.execution.succeeded", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(1)
  const root = draw(fake)!
  expect(byKey(root, square(4))!.props.enter).toBe("fade slide-up spring:0.4")
  expect(byKey(root, square(3))!.props.enter).toBeUndefined()
  expect(byKey(root, square(3))!.props.layout).toBe(true)
  await fake.clock.advance(1.5)
  expect(moving(draw(fake))).toBe(false)
  fake.route(session(OTHER))
  await fake.clock.flush()
  expect(shownKeys(draw(fake, { ...PROPS, sessionId: OTHER }))).toHaveLength(5)
  expect(moving(draw(fake, { ...PROPS, sessionId: OTHER }))).toBe(false)
})

test("a refresh with no new message, and reduced motion, bring no arrival", async () => {
  const fake = await shown(3)
  fake.events.emit({ type: "session.compaction.ended", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(1)
  expect(moving(draw(fake))).toBe(false)
  fake.view.reducedMotion = true
  fake.server.sessions.get(`local/${SESSION}`)!.messages.push(user(msgID(4), 1797521900000), assistant(msgID(4, "a"), 1797521900010))
  fake.events.emit({ type: "session.execution.succeeded", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(1)
  expect(shownKeys(draw(fake))).toHaveLength(4)
  expect(moving(draw(fake))).toBe(false)
})

test("a short column drops slots until ↩, squares, lines and ★ fit", async () => {
  const DAY = 86_400_000
  const from = 1797521844324
  const turns = Array.from({ length: 10 }, (_, index) => {
    const at = from + index * 1000 + (index >= 5 ? 2 * DAY : 0)
    return [user(msgID(index + 1), at), assistant(msgID(index + 1, "a"), at + 10), idle(msgID(index + 1, "i"), at + 20)]
  })
  // A compaction between the third and the fourth question, a new day between the fifth and the sixth.
  const messages = [...turns.slice(0, 3).flat(), compaction(msgID(3, "c"), from + 2500), ...turns.slice(3).flat()]
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages, inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  fake.loadTranscript(SESSION, messages)
  fake.read(msgID(5, "a"))
  const tall = byKey(draw(fake)!, "list")!.children.map((child) => child.props.key as string)
  expect(tall.some((key) => key.startsWith("cmp:")) && tall.some((key) => key.startsWith("day:"))).toBe(true)
  for (const height of [160, 220, 260, 300, 823]) {
    const list = byKey(draw(fake, { ...PROPS, height })!, "list")!
    const used = 52 + list.children.reduce((sum, child) => sum + ((child.props.mt as number | undefined) ?? 0) + (child.props.h as number), 0)
    const slots = list.children.filter((child) => /^(sq|gap):/.test(child.props.key as string)).length
    expect(used <= height || slots === 5, `height ${height}: ${used} pt in ${slots} slots`).toBe(true)
    if (height === 823) expect(slots).toBe(9)
  }
})

test("a message just sent is the one selected, until the reader scrolls back past the one before it", async () => {
  const fake = await shown(3)
  // The app reads the message at the top of the screen: after a send, the reply before still fills it.
  fake.read(msgID(2, "a"))
  const selected = () => [1, 2, 3, 4].filter((n) => byKey(draw(fake)!, square(n))?.props.selected === true)
  expect(selected()).toEqual([2])
  fake.server.sessions.get(`local/${SESSION}`)!.messages.push(user(msgID(4), 1797521900000))
  fake.events.emit({ type: "session.inbox.delivered", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(1)
  expect(selected()).toEqual([4])
  // The app following the end: the reply before, then the new message at the top.
  fake.read(msgID(3, "a"))
  expect(selected()).toEqual([4])
  fake.read(msgID(4))
  expect(selected()).toEqual([4])
  // A reload of the list keeps it.
  fake.events.emit({ type: "session.execution.succeeded", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(1)
  expect(selected()).toEqual([4])
  // Scrolling back further: the strip follows the reading again.
  fake.read(msgID(1, "a"))
  expect(selected()).toEqual([1])
  fake.read(msgID(3))
  expect(selected()).toEqual([3])
})
