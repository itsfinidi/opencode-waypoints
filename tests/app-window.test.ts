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

test("a listener that throws reaches the test", () => {
  // The fakes must not hide a failing listener of the plugin.
  const fake = fakeCtx()
  fake.services.Timeline.Changed.Connect(() => {
    throw new Error("boom")
  })
  expect(() => fake.services.Timeline.Changed.emit()).toThrow("boom")
})
