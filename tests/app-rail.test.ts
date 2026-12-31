import { beforeEach, expect, test, vi } from "vitest"
import { problems } from "../src/guard"
import { startWindow } from "../src/app/window"
import * as build from "../src/model/build"
import * as window from "../src/model/window"
import * as messages from "../src/source/messages"
import { assistant, childSession, compaction, idle, msgID, rootSession, transcript, user } from "./fixtures/api"
import { fakeCtx, session, type FakeOptions } from "./fixtures/ctx"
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
async function shown(count: number, data: unknown = rootSession(SESSION), loaded = true, options: FakeOptions = {}) {
  const fake = fakeCtx(options)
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
  const tip = (n: number) => walk(button(n)).find((node) => node.type === "tooltip" && node.props.open === true)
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
  const preview = () => walk(target()).some((n) => n.type === "tooltip" && n.props.open === true)
  target().props.onHover({ entered: true })
  expect(preview()).toBe(true)
  target().props.onContextMenu({ x: 800, y: 450 })
  expect(fake.services.Menu.OpenAsync).toHaveBeenCalledOnce()
  expect(preview()).toBe(false)
  await fake.clock.flush()
  target().props.onHover({ entered: true })
  expect(preview()).toBe(true)
})

test("while a square's menu is open, the pointer over a square opens no preview under it", async () => {
  const fake = await shown(3)
  let close: (picked: string | null) => void = () => {}
  fake.services.Menu.OpenAsync.mockImplementationOnce(() => new Promise((done) => (close = done)))
  const preview = () => walk(draw(fake)!).some((n) => n.type === "tooltip" && n.props.open === true)
  const over = (n: number) => byKey(draw(fake)!, square(n))!.props.onHover({ entered: true })
  over(2)
  byKey(draw(fake)!, square(2))!.props.onContextMenu({ x: 800, y: 450 })
  // Without its card the square is drawn again, under the same pointer.
  over(2)
  expect(preview()).toBe(false)
  close(null)
  await fake.clock.flush()
  over(3)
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

/** Where the end of a reply is, as the app's list of one row under it says: on screen, or past its foot or its top. */
const endOf = (fake: ReturnType<typeof fakeCtx>, reply: string, where: "seen" | "below" | "above", sessionId = SESSION) => {
  const root = fake.render("end", { sessionId, messageId: reply }) as FakeNode | null
  const list = root && walk(root).find((each) => each.type === "virtualList")
  if (!list) return false
  list.props.onVisibleRows({ kind: "visible-rows", ...{ seen: { first: 0, last: 1 }, below: { first: 0, last: 0 }, above: { first: 1, last: 1 } }[where] })
  return true
}
const selectedOf = (fake: ReturnType<typeof fakeCtx>) => walk(draw(fake)!).filter((each) => each.props.selected === true).map((each) => each.props.key)
/** Sends message `n` in the session shown; its reply is not there yet. */
async function send(fake: ReturnType<typeof fakeCtx>, n: number) {
  fake.server.sessions.get(`local/${SESSION}`)!.messages.push(user(msgID(n), 1797521900000))
  fake.events.emit({ type: "session.inbox.delivered", data: { sessionID: SESSION }, serverId: "local" })
  await fake.clock.advance(1)
}

test("after a send, scrolling up goes through every message, and back at the end the last one is selected again", async () => {
  const fake = await shown(33)
  fake.read(msgID(33, "a"))
  endOf(fake, msgID(33, "a"), "seen")
  await send(fake, 34)
  expect(selectedOf(fake)).toEqual([square(34)])
  // Its reply comes: a short one, so the reply to 33 still fills the top of the screen.
  fake.loadTranscript(SESSION, transcript(34))
  expect(endOf(fake, msgID(34, "a"), "seen")).toBe(true)
  expect(selectedOf(fake)).toEqual([square(34)])
  // Up, inside the reply to 33: the app says nothing new about what is at the top.
  endOf(fake, msgID(34, "a"), "below")
  expect(selectedOf(fake)).toEqual([square(33)])
  endOf(fake, msgID(33, "a"), "below")
  fake.read(msgID(32, "a"))
  expect(selectedOf(fake)).toEqual([square(32)])
  // Down to the end again.
  fake.read(msgID(33, "a"))
  expect(selectedOf(fake)).toEqual([square(33)])
  endOf(fake, msgID(33, "a"), "seen")
  endOf(fake, msgID(34, "a"), "seen")
  expect(selectedOf(fake)).toEqual([square(34)])
})

test("while the last message has no reply yet, scrolling up lets it go and coming back selects it", async () => {
  const fake = await shown(3)
  fake.read(msgID(3, "a"))
  endOf(fake, msgID(3, "a"), "seen")
  await send(fake, 4)
  expect(selectedOf(fake)).toEqual([square(4)])
  endOf(fake, msgID(3, "a"), "below")
  expect(selectedOf(fake)).toEqual([square(3)])
  endOf(fake, msgID(3, "a"), "seen")
  expect(selectedOf(fake)).toEqual([square(4)])
})

test("with no reply yet and a short one before, the end selects the last message whatever is at the top", async () => {
  const fake = await shown(4)
  fake.read(msgID(3, "a"))
  endOf(fake, msgID(4, "a"), "seen")
  await send(fake, 5)
  expect(selectedOf(fake)).toEqual([square(5)])
  endOf(fake, msgID(4, "a"), "below")
  expect(selectedOf(fake)).toEqual([square(3)])
  endOf(fake, msgID(4, "a"), "seen")
  expect(selectedOf(fake)).toEqual([square(5)])
})

test("a message sent while reading further up stays selected until the app has gone to the end and the reader leaves it", async () => {
  const fake = await shown(3)
  fake.read(msgID(3, "a"))
  endOf(fake, msgID(3, "a"), "below")
  await send(fake, 4)
  expect(selectedOf(fake)).toEqual([square(4)])
  endOf(fake, msgID(3, "a"), "seen")
  expect(selectedOf(fake)).toEqual([square(4)])
  endOf(fake, msgID(3, "a"), "below")
  expect(selectedOf(fake)).toEqual([square(3)])
})

test("only the last two replies are watched, only in the session shown", async () => {
  const fake = await shown(5)
  const drawn = (n: number, sessionId = SESSION) => fake.render("end", { sessionId, messageId: msgID(n, "a") }) !== null
  expect([1, 2, 3, 4, 5].map((n) => drawn(n))).toEqual([false, false, false, true, true])
  expect(drawn(5, OTHER)).toBe(false)
})

test("an end that went away without a word is forgotten, and one still there says so again", async () => {
  const fake = await shown(9)
  fake.read(msgID(8, "a"))
  endOf(fake, msgID(9, "a"), "seen")
  expect(selectedOf(fake)).toEqual([square(9)])
  // Short replies: another one is at the top and the end is still on screen, as the new list says.
  fake.read(msgID(7, "a"))
  endOf(fake, msgID(9, "a"), "seen")
  await fake.clock.advance(1)
  expect(selectedOf(fake)).toEqual([square(9)])
  // Far away at once: the app took the end off the screen and nobody said it.
  fake.read(msgID(2))
  await fake.clock.advance(1)
  expect(selectedOf(fake)).toEqual([square(2)])
})

test("a square of the last screenful is the one selected after clicking it, until the reader moves", async () => {
  const fake = await shown(9)
  fake.read(msgID(6, "a"))
  endOf(fake, msgID(9, "a"), "seen")
  byKey(draw(fake)!, square(8))!.props.onPress({ kind: "press" })
  await fake.clock.advance(7)
  // 8 is on screen, but the conversation has no room to put it at the top.
  expect(selectedOf(fake)).toEqual([square(8)])
  endOf(fake, msgID(9, "a"), "below")
  expect(selectedOf(fake)).toEqual([square(6)])
  endOf(fake, msgID(9, "a"), "seen")
  expect(selectedOf(fake)).toEqual([square(9)])
})

test("without the slot under the replies the strip still follows the top of the screen", async () => {
  const fake = await shown(5, rootSession(SESSION), true, { refused: ["session.message.footer"] })
  fake.read(msgID(4, "a"))
  expect(selectedOf(fake)).toEqual([square(4)])
})

// ---- In the session's header, or at the edge of a narrow window, which has no such header.

const HEADER_PROPS = { sessionId: SESSION, directory: "/sample/project", active: true, compact: false }
/** What each of the two slots shows, in an app that does not give its width. */
const both = (fake: ReturnType<typeof fakeCtx>, props: Record<string, unknown> = {}) => ({
  edge: fake.render("strip", { ...PROPS, width: undefined }) as FakeNode | null,
  header: fake.render("header", { ...HEADER_PROPS, ...props }) as FakeNode | null,
})
const wide = async (count: number, options: FakeOptions = {}) => {
  const fake = await shown(count, rootSession(SESSION), true, options)
  fake.resize("wide")
  return fake
}

test("a wide window has the strip in the session's header, and its edge is empty", async () => {
  const fake = await wide(30)
  // Before the app's own ring and button, which are 10 and 20.
  expect(fake.slots.find((slot) => slot.at === "session.header")).toMatchObject({ id: "header", order: 5 })
  fake.read(msgID(15))
  const { edge, header } = both(fake)
  expect(edge).toBeNull()
  expect(byKey(header!, "strip")!.type).toBe("row")
  expect(shownKeys(header)).toEqual([square(1), "gap:head", square(13), square(14), square(15), square(16), square(17), "gap:tail", square(30)])
  byKey(header!, square(16))!.props.onPress({ kind: "press" })
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenLastCalledWith(SESSION, msgID(16), { highlight: true })
})

test("when the title needs the room the header has five places, and nine again after", async () => {
  const fake = await wide(30)
  fake.read(msgID(15))
  expect(shownKeys(both(fake, { compact: true }).header)).toEqual([square(1), "gap:head", square(15), "gap:tail", square(30)])
  expect(shownKeys(both(fake).header)).toHaveLength(9)
  // Also with a page held.
  byKey(both(fake).header!, "gap:head")!.props.onPress({ kind: "press" })
  expect(shownKeys(both(fake, { compact: true }).header)).toHaveLength(5)
})

test("in the header, nothing is drawn for another session, the setting off or one message", async () => {
  const fake = await wide(3)
  expect(both(fake).header).not.toBeNull()
  expect(both(fake, { sessionId: OTHER }).header).toBeNull()
  expect(both(fake, { sessionId: undefined }).header).toBeNull()
  fake.store.Value("settings", {}).Set({ strip: false, numbers: true })
  expect(both(fake)).toEqual({ edge: null, header: null })
  expect(both(await wide(1))).toEqual({ edge: null, header: null })
})

test("a narrow window has the strip at its edge, and a wide one in the header again", async () => {
  const fake = await wide(5)
  fake.resize("narrow")
  const narrow = both(fake)
  expect(narrow.header).toBeNull()
  expect(narrow.edge!.props.w).toBe(34)
  expect(byKey(narrow.edge!, "strip")!.type).toBe("col")
  fake.resize("wide")
  expect(both(fake)).toMatchObject({ edge: null, header: { type: "row" } })
})

test("changing place forgets the hover and its card", async () => {
  const fake = await wide(30)
  fake.read(msgID(15))
  const first = both(fake).header!
  byKey(first, "strip")!.props.onHover({ kind: "hover", entered: true })
  byKey(first, square(15))!.props.onHover({ kind: "hover", entered: true })
  const tips = (root: FakeNode | null) => walk(root!).filter((n) => n.type === "tooltip" && n.props.open === true).length
  expect(tips(both(fake).header)).toBe(1)
  // The pointer's leave never comes: its square is gone with the slot.
  fake.resize("narrow")
  expect(tips(both(fake).edge)).toBe(0)
  fake.read(msgID(25))
  expect(shownKeys(both(fake).edge)).toContain(square(25))
})

test("without Layout, with a Narrow that fails or with the slot refused, the strip stays at the edge", async () => {
  expect(both(await wide(3, { broken: ["Layout"] }))).toMatchObject({ header: null, edge: { props: { w: 34 } } })
  const failing = await wide(3)
  failing.services.Layout.Narrow.mockImplementation(() => {
    throw new Error("no layout")
  })
  expect(both(failing)).toMatchObject({ header: null, edge: { props: { w: 34 } } })
  const refused = await wide(3, { refused: ["session.header"] })
  expect(both(refused).edge!.props.w).toBe(34)
  expect(problems().has("rail.header")).toBe(true)
})

// ---- In the middle of the header, when the app gives what it takes to know where that is.

/** The app draws the window's edge first, which gives the window's width, then the header's slots in order. */
const middle = (fake: ReturnType<typeof fakeCtx>, width: number | undefined, compact = false) => {
  fake.render("strip", { ...PROPS, width })
  return { room: fake.render("header", { ...HEADER_PROPS, compact }) as FakeNode | null, center: fake.render("center", { ...HEADER_PROPS, compact }) as FakeNode | null }
}
/** ↩ and ★, the piece's ends, nine squares and eight spaces. */
const NINE = 60 + 10 + 9 * 22 + 8 * 10
/** The middle of the strip, from the end of a header `header` points wide whose own slot ends `end` points before it. */
const middleOf = (center: FakeNode, end: number, wide: number) => end + (center.children[0]!.props.pin as { right: number }).right + wide / 2

test("the strip goes in the middle of the header, whatever the side panel takes", async () => {
  const fake = await wide(30)
  fake.read(msgID(15))
  expect(fake.slots.find((slot) => slot.id === "center")).toMatchObject({ at: "session.header", order: 30 })
  const open = middle(fake, 1400)
  // Its own place takes nothing, and the room it needs is kept before the app's buttons.
  expect(open.center!.props).toMatchObject({ w: 0, ml: -8 })
  expect(shownKeys(open.center)).toHaveLength(9)
  expect(middleOf(open.center!, 56, NINE)).toBe(1384 / 2)
  expect(byKey(open.room!, "list")).toBeUndefined()
  expect(open.room!.props.w).toBe(1384 / 2 - 56 - 64 + NINE / 2)
  // 1920 wide with a panel of 800: the header is 1096.
  fake.panel(800)
  expect(middleOf(middle(fake, 1920).center!, 28, NINE)).toBe((1920 - 16 - 808) / 2)
})

test("a short session is in the middle too", async () => {
  const fake = await wide(3)
  expect(middleOf(middle(fake, 1400).center!, 56, 60 + 10 + 3 * 22 + 2 * 10)).toBe(692)
})

test("with no room in the middle the strip goes beside the app's buttons, with what fits", async () => {
  const fake = await wide(30)
  fake.read(msgID(15))
  // The title is long: it needs the middle.
  const long = middle(fake, 1400, true)
  expect(long.center).toBeNull()
  expect(shownKeys(long.room)).toHaveLength(9)
  // The panel leaves a header of 600.
  fake.panel(1296)
  const small = middle(fake, 1920)
  expect(small.center).toBeNull()
  expect(shownKeys(small.room)).toHaveLength(9)
  const both = middle(fake, 1920, true)
  expect(both.center).toBeNull()
  expect(shownKeys(both.room)).toHaveLength(5)
})

test("tabs down the left side, of a width the app does not tell, leave the strip beside the buttons", async () => {
  const fake = await wide(5)
  expect(middle(fake, 1400).center).not.toBeNull()
  expect(fake.render("tabs", {})).toBeNull()
  const after = middle(fake, 1400)
  expect(after.center).toBeNull()
  expect(shownKeys(after.room)).toHaveLength(5)
})

test("an app that does not give the window's width, or the panel's, keeps the strip beside its buttons", async () => {
  const none = middle(await wide(5), undefined)
  expect(none.center).toBeNull()
  expect(shownKeys(none.room)).toHaveLength(5)
  const old = await wide(5)
  old.services.Layout.SideWidth = undefined as never
  old.panel(600)
  expect(middle(old, 1400).center).toBeNull()
  const refused = await wide(5, { refused: ["sidebar.footer"] })
  expect(middle(refused, 1400).center).toBeNull()
})

test("nothing keeps room in the header when there is no strip to draw", async () => {
  expect(middle(await wide(1), 1400)).toEqual({ room: null, center: null })
  const fake = await wide(5)
  fake.store.Value("settings", {}).Set({ strip: false, numbers: true })
  expect(middle(fake, 1400)).toEqual({ room: null, center: null })
})

test("the header draws again when the window's width changes", async () => {
  const fake = await wide(5)
  middle(fake, 1400)
  const before = fake.signalOf("center")!.Version()
  middle(fake, 1400)
  expect(fake.signalOf("center")!.Version()).toBe(before)
  middle(fake, 1500)
  expect(fake.signalOf("center")!.Version()).toBeGreaterThan(before)
})

test("the focus command finds the square in the header, and the side arrows move from it", async () => {
  const fake = await wide(5)
  fake.read(msgID(3))
  both(fake)
  fake.added.commands.find((command) => command.id === "focus").run()
  expect(fake.services.Layout.Focus).toHaveBeenCalledWith(square(3))
  const ring = () => both(fake).header!.children.flatMap(walk).filter((n) => n.props.outline === "border-focus").map((n) => n.props.key)
  expect(ring()).toEqual([square(3)])
  const key = (keyName: string) => byKey(both(fake).header!, "list")!.props.onKey({ kind: "key-down", keyName })
  key("ArrowRight")
  expect(ring()).toEqual([square(4)])
  key("ArrowLeft")
  key("ArrowLeft")
  expect(ring()).toEqual([square(2)])
})

test("the diagnostics say where the strip is", async () => {
  const report = async (fake: ReturnType<typeof fakeCtx>) => {
    both(fake)
    fake.added.commands.find((command) => command.id === "diagnose").run()
    return (fake.services.Dialog.AlertAsync.mock.calls.at(-1)![0] as { body: string }).body
  }
  const fake = await wide(3)
  expect(await report(fake)).toContain("rail (header)")
  fake.resize("narrow")
  expect(await report(fake)).toContain("rail (edge)")
})

test("a menu that fails does not keep the previews away", async () => {
  const fake = await shown(3)
  fake.services.Menu.OpenAsync.mockImplementationOnce(() => Promise.reject(new Error("no menu")))
  byKey(draw(fake)!, square(3))!.props.onContextMenu({ x: 800, y: 450 })
  await fake.clock.flush()
  byKey(draw(fake)!, square(3))!.props.onHover({ entered: true })
  expect(walk(draw(fake)!).some((n) => n.type === "tooltip" && n.props.open === true)).toBe(true)
})

/** How far the entry `key` is from the end that stays put: the foot of the column, or the end of the row. */
const above = (root: FakeNode, key: string) => {
  const row = byKey(root, "strip")!.type === "row"
  const rail = walk(root).find((node) => node.props.pin?.bottom !== undefined && byKey(node, "list"))
  let y = row ? 0 : rail!.props.pin.bottom + 20
  for (const child of [...byKey(root, "list")!.children].reverse()) {
    if (child.props.key === key) return y
    y += ((row ? child.props.w : child.props.h) as number) + (((row ? child.props.ml : child.props.mt) as number | undefined) ?? 0)
  }
  throw new Error(`no ${key}`)
}

for (const at of ["header", "edge"] as const)
  test(`${at}: the gap being pressed stays under the pointer, and one click too many at the end jumps nowhere`, async () => {
    const fake = await wide(30)
    if (at === "edge") fake.resize("narrow")
    // Compactions: some pages have lines and others none.
    fake.server.put("local", SESSION, {
      data: rootSession(SESSION),
      messages: transcript(30).flatMap((message, index) => (index === 3 * 9 || index === 3 * 15 || index === 3 * 16 ? [{ id: `msg_c${index}`, type: "compaction", status: "completed", reason: "auto", summary: "", time: { created: (message.time as { created: number }).created - 1 } }, message] : [message])),
      inbox: [],
    })
    fake.route(session(OTHER))
    await fake.clock.flush()
    fake.route(session(SESSION))
    await fake.clock.flush()
    fake.read(msgID(30))
    const now = async () => both(fake)[at]!
    byKey(await now(), "strip")!.props.onHover({ kind: "hover", entered: true })
    let lines = 0
    for (const id of ["head", "tail"]) {
      const place = above(await now(), `gap:${id}`)
      for (let press = 0; press < 5; press++) {
        byKey(await now(), `gap:${id}`)!.props.onPress({ kind: "press" })
        const root = await now()
        lines += shownKeys(root).filter((key) => key.startsWith("cmp:")).length
        if (press < 4) expect(above(root, `gap:${id}`), `${id}, press ${press + 1}`).toBe(place)
      }
      // The last page has no hole: a message took the gap's place, under the pointer.
      const next = square(id === "head" ? 2 : 29)
      // Only the jumps to it: an earlier one may still be looking for its message.
      const jumps = () => fake.services.Timeline.ScrollToMessage.mock.calls.filter((call) => `sq:${call[1]}` === next).length
      expect(above(await now(), next)).toBe(place)
      const press = async () => byKey(await now(), next)!.props.onPress({ kind: "press" })
      await press()
      await fake.clock.advance(1)
      await press()
      expect(jumps(), `${id}: still clicking`).toBe(0)
      // Clicks after a pause are meant for the message, and so are those of a pointer that comes back.
      if (id === "head") await fake.clock.advance(2)
      else {
        byKey(await now(), next)!.props.onHover({ kind: "hover", entered: false })
        byKey(await now(), next)!.props.onHover({ kind: "hover", entered: true })
      }
      await press()
      expect(jumps(), id).toBeGreaterThan(0)
      await fake.clock.flush()
    }
    expect(lines).toBeGreaterThan(0)
  })

test("the page stays when the pointer leaves, until the reader moves the conversation", async () => {
  const fake = await wide(30)
  fake.read(msgID(30))
  const now = async () => both(fake).header!
  const hover = async (entered: boolean) => byKey(await now(), "strip")!.props.onHover({ kind: "hover", entered })
  await hover(true)
  byKey(await now(), "gap:head")!.props.onPress({ kind: "press" })
  const page = shownKeys(await now())
  expect(page).toContain(square(19))
  await hover(false)
  expect(shownKeys(await now())).toEqual(page)
  fake.read(msgID(29))
  expect(shownKeys(await now())).toContain(square(29))
  // Moved while the pointer was over the strip: it follows as soon as the pointer leaves.
  await hover(true)
  byKey(await now(), "gap:head")!.props.onPress({ kind: "press" })
  fake.read(msgID(28))
  expect(shownKeys(await now())).not.toContain(square(28))
  await hover(false)
  expect(shownKeys(await now())).toContain(square(28))
})

test("a gap's text opens under the pointer, goes when the gap is pressed and comes back with the pointer", async () => {
  const fake = await shown(30)
  fake.read(msgID(15))
  const gap = () => byKey(draw(fake)!, "gap:head")!
  const open = () => walk(gap()).some((n) => n.type === "tooltip" && n.props.open === true)
  gap().props.onHover({ kind: "hover", entered: true })
  expect(open()).toBe(true)
  gap().props.onPress({ kind: "press" })
  expect(open()).toBe(false)
  gap().props.onHover({ kind: "hover", entered: false })
  gap().props.onHover({ kind: "hover", entered: true })
  expect(open()).toBe(true)
  byKey(draw(fake)!, "strip")!.props.onHover({ kind: "hover", entered: false })
  expect(open()).toBe(false)
})

/** Draws again and again as the app does: `compact` is about what it drew last, when more than `fits` squares were too many. */
const settle = (draw: (compact: boolean) => FakeNode | null, fits: number, compact = false) =>
  Array.from({ length: 8 }, () => {
    const slots = shownKeys(draw(compact)).length
    compact = slots > fits
    return slots
  })

test("a strip that got shorter to fit does not grow back until the header changes", async () => {
  const fake = await wide(30)
  fake.read(msgID(15))
  const at = (width: number) => (compact: boolean) => {
    const { room, center } = middle(fake, width, compact)
    return center ?? room
  }
  expect(new Set(settle(at(1000), 8).slice(1)).size).toBe(1)
  // With room again: what the app still says about the last header is not held against the new one.
  expect(settle(at(1400), 9, true).slice(1)).toEqual([9, 9, 9, 9, 9, 9, 9])
  // The side panel takes the room, and gives it back.
  fake.panel(700)
  expect(new Set(settle(at(1400), 8).slice(1)).size).toBe(1)
  fake.panel(undefined)
  expect(settle(at(1400), 9, true).slice(1)).toEqual([9, 9, 9, 9, 9, 9, 9])
})

test("closing the side panel: what did not fit while the header was still growing is asked again once it has grown", async () => {
  const fake = await wide(30)
  fake.read(msgID(15))
  const centered = (compact: boolean) => middle(fake, 1400, compact).center !== null
  expect(centered(false)).toBe(true)
  const close = () => {
    fake.panel(800)
    middle(fake, 1400, true)
    fake.panel(undefined)
    // As the app says it while the panel leaves: the title fits, it does not, and it does again.
    return [centered(false), centered(true), centered(false)]
  }
  expect(close()).toEqual([true, false, false])
  const before = fake.signalOf("center")!.Version()
  await fake.clock.advance(0.5)
  expect(fake.signalOf("center")!.Version()).toBeGreaterThan(before)
  expect(centered(false)).toBe(true)
  // A title that needs the middle keeps it: asked once, not for ever.
  close()
  await fake.clock.advance(0.5)
  expect([centered(false), centered(true), centered(false), centered(false)]).toEqual([true, false, false, false])
  await fake.clock.advance(5)
  expect(centered(false)).toBe(false)
})

test("opening the panel again before that keeps what the narrower header says", async () => {
  const fake = await wide(30)
  fake.read(msgID(15))
  fake.panel(800)
  middle(fake, 1400)
  fake.panel(undefined)
  middle(fake, 1400, true)
  fake.panel(800)
  const slots = (compact: boolean) => shownKeys(middle(fake, 1400, compact).room).length
  const seen = [slots(false), slots(true), slots(false)]
  expect(seen[2]).toBe(seen[1])
  await fake.clock.advance(0.5)
  expect(slots(false)).toBe(seen[1])
})

test("nor does it with the tabs down the left side, where the header's width is not known", async () => {
  const fake = await wide(30)
  fake.read(msgID(15))
  fake.render("tabs", {})
  const header = (compact: boolean) => middle(fake, 1400, compact).room
  expect(settle(header, 8)).toEqual([9, 5, 5, 5, 5, 5, 5, 5])
  fake.panel(700)
  expect(settle(header, 8, true)).toEqual([5, 9, 5, 5, 5, 5, 5, 5])
  fake.panel(undefined)
  expect(settle(header, 9, true).slice(1)).toEqual([9, 9, 9, 9, 9, 9, 9])
})
