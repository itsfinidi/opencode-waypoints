import { expect, test } from "vitest"
import { startWindow } from "../src/app/window"
import { assistant, msgID, rootSession, transcript, unreachable, user } from "./fixtures/api"
import { fakeCtx, session } from "./fixtures/ctx"
import { byKey, node } from "./fixtures/ui"

const SESSION = "ses_sampleA000000000000000"
const PROPS = { sessionId: SESSION, height: 823, width: 1400 }
const REMOTE = "plugin:two"

const squares = (fake: ReturnType<typeof fakeCtx>) => {
  const root = fake.render("strip", PROPS)
  return root ? byKey(node(root), "list")!.children.length : 0
}

test("events of another server are ignored, and the old server's are dropped after a switch", async () => {
  const fake = fakeCtx()
  // The same session id on two servers: two sessions.
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(3), inbox: [] })
  fake.server.put(REMOTE, SESSION, { data: rootSession(SESSION), messages: transcript(2), inbox: [] })
  fake.route(session(SESSION, REMOTE))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(squares(fake)).toBe(2)
  fake.server.sessions.get(`${REMOTE}/${SESSION}`)!.messages.push(user(msgID(3), 1797521900000), assistant(msgID(3, "a"), 1797521900010))
  const before = fake.server.paths.length
  fake.events.emit({ type: "session.execution.succeeded", data: { sessionID: SESSION } })
  await fake.clock.advance(1)
  expect(fake.server.paths.length).toBe(before)
  expect(squares(fake)).toBe(2)
  fake.eventsOf(REMOTE).emit({ type: "session.execution.succeeded", data: { sessionID: SESSION } })
  await fake.clock.advance(1)
  expect(squares(fake)).toBe(3)
  expect(fake.server.paths.every((each) => each.server === REMOTE)).toBe(true)

  fake.route(session(SESSION))
  await fake.clock.flush()
  expect(fake.eventsOf(REMOTE).listeners()).toBe(0)
  expect(fake.events.listeners()).toBe(1)
  expect(squares(fake)).toBe(3)
  fake.server.sessions.get(`local/${SESSION}`)!.messages.push(user(msgID(4), 1797521900000))
  const after = fake.server.paths.length
  fake.eventsOf(REMOTE).emit({ type: "session.execution.succeeded", data: { sessionID: SESSION } })
  await fake.clock.advance(1)
  expect(fake.server.paths.length).toBe(after)
  fake.events.emit({ type: "session.execution.succeeded", data: { sessionID: SESSION } })
  await fake.clock.advance(1)
  expect(squares(fake)).toBe(4)
  expect(fake.server.paths.slice(after).every((each) => each.server === "local")).toBe(true)
})

test("a session routed after start opens although the signal does not give its server", async () => {
  // OpenCode Desktop 2.6.1: RoutedChanged gives the session without serverId; Routed() has it.
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(3), inbox: [] })
  startWindow(fake.ctx, fake.host)
  fake.route(session(SESSION))
  await fake.clock.flush()
  expect(squares(fake)).toBe(3)
})

test("a routed signal for a session Routed() does not show opens nothing", async () => {
  // The server is never guessed: without it the marks could land under another key.
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(3), inbox: [] })
  startWindow(fake.ctx, fake.host)
  fake.services.Sessions.RoutedChanged.emit({ id: SESSION, title: "Sample session" })
  await fake.clock.flush()
  expect(squares(fake)).toBe(0)
  expect(fake.server.paths.length).toBe(0)
})

test("disposing closes the feed and cancels the jump", async () => {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(30), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  byKey(node(fake.render("strip", PROPS)), `sq:${msgID(1)}`)!.props.onPress({ kind: "press" })
  // A failing refresh leaves a retry waiting, and the jump its check.
  fake.server.RequestAsync.mockImplementation(async (_method, path) => ({ text: "", ...unreachable(path) }))
  fake.services.Server.Connected.emit(true)
  await fake.clock.flush()
  expect(fake.clock.pending()).toBeGreaterThan(0)
  fake.Disposing.emit("window-close")
  expect(fake.clock.pending()).toBe(0)
  const before = fake.server.paths.length
  const scrolls = fake.services.Timeline.ScrollToMessage.mock.calls.length
  fake.services.Timeline.Changed.emit()
  await fake.clock.advance(60)
  expect(fake.server.paths.length).toBe(before)
  expect(fake.services.Timeline.ScrollToMessage.mock.calls.length).toBe(scrolls)
  expect(fake.services.Toast.Show).not.toHaveBeenCalled()
})

test("the menus failing to get I18n leave settings, commands and the strip working", async () => {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(3), inbox: [] })
  fake.route(session(SESSION))
  // Only the menus' own lookup fails; every other part gets the service.
  const getService = fake.ctx.GetService.bind(fake.ctx)
  ;(fake.ctx as { GetService: (name: string) => unknown }).GetService = (name: string) => {
    if (name === "I18n" && /addMenus/.test(new Error().stack ?? "")) throw new Error("no I18n here")
    return getService(name as "I18n")
  }
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(fake.added.settings.length).toBe(1)
  expect(fake.added.commands.map((command) => command.id)).toEqual(["toggle", "back", "focus", "find", "remember", "diagnose"])
  expect(fake.added.menuItems).toEqual([])
  expect(squares(fake)).toBe(3)
})

test("a listener that throws reaches the test", () => {
  // The fakes must not hide a failing listener of the plugin.
  const fake = fakeCtx()
  fake.services.Timeline.Changed.Connect(() => {
    throw new Error("boom")
  })
  expect(() => fake.services.Timeline.Changed.emit()).toThrow("boom")
})

test("older history paging in (Timeline.Changed) does not reload the list", async () => {
  // OpenCode Desktop 2.6.1 fires Timeline.Changed 3 or 4 times for every page of older turns it
  // loads while the user scrolls up; the session's own events cover every real change. Waypoints
  // listens to it only to read which question each loaded reply answers (`Timeline.Turns`).
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(30), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  const before = fake.server.paths.length
  for (let page = 0; page < 4; page++) fake.services.Timeline.Changed.emit()
  await fake.clock.advance(5)
  expect(fake.server.paths.length).toBe(before)
  expect(fake.services.Timeline.Changed.listeners()).toBe(1)
})
