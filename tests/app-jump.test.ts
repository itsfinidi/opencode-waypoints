import { expect, test, vi } from "vitest"
import { createJumper } from "../src/app/jump"
import { problems } from "../src/app/guard"
import { safeDelay, startWindow } from "../src/app/window"
import { msgID, rootSession, transcript } from "./fixtures/api"
import { fakeClock, fakeCtx, session } from "./fixtures/ctx"
import { byKey, fakeTexts, node } from "./fixtures/ui"

const SESSION = "ses_sampleA000000000000000"
const OTHER = "ses_sampleB000000000000000"

/**
 * A jumper over a timeline that loads the message after `landsOn` calls to `scroll` (never for
 * 0), and reads it from the call `readsOn` on (by default when it lands; never for 0). Before
 * that, the app reads the message just above it.
 */
function jumper(landsOn: number, readsOn = landsOn) {
  const clock = fakeClock()
  let calls = 0
  let target: string | undefined
  const deps = {
    scroll: vi.fn((_session: string, message: string) => (calls++, (target = message), true)),
    loaded: vi.fn(() => landsOn > 0 && calls >= landsOn),
    active: () => (readsOn > 0 && calls >= readsOn ? target : calls > 0 ? msgID(6) : undefined),
    delay: (seconds: number, fn: () => void) => clock.task.delay(seconds, fn),
    toast: vi.fn(),
    texts: fakeTexts(),
    changed: vi.fn(),
  }
  return { clock, deps, jumps: createJumper(deps) }
}

test("a near jump calls scroll once", async () => {
  const { clock, deps, jumps } = jumper(1)
  jumps.jump(SESSION, msgID(7), 7)
  expect(deps.scroll).toHaveBeenCalledWith(SESSION, msgID(7))
  expect(jumps.seeking()).toBe(7)
  await clock.advance(10)
  expect(deps.scroll).toHaveBeenCalledTimes(1)
  expect(jumps.seeking()).toBeUndefined()
  expect(deps.toast).not.toHaveBeenCalled()
  expect(clock.pending()).toBe(0)
})

test("a far jump calls scroll twice and succeeds", async () => {
  const { clock, deps, jumps } = jumper(2)
  jumps.jump(SESSION, msgID(1), 1)
  await clock.advance(1.25)
  expect(deps.scroll).toHaveBeenCalledTimes(1)
  expect(jumps.seeking()).toBe(1)
  await clock.advance(0.25)
  expect(deps.scroll).toHaveBeenCalledTimes(2)
  await clock.advance(10)
  expect(deps.scroll).toHaveBeenCalledTimes(2)
  expect(jumps.seeking()).toBeUndefined()
  expect(deps.toast).not.toHaveBeenCalled()
  expect(clock.pending()).toBe(0)
})

test("a loaded message the app stops one short of gets one more scroll", async () => {
  // OpenCode Desktop 2.6.1: the first ScrollToMessage leaves the message 64 pt down and the app
  // reads the reply above it; a second call puts it on top.
  const { clock, deps, jumps } = jumper(1, 2)
  jumps.jump(SESSION, msgID(7), 7, msgID(6))
  await clock.advance(0.25)
  expect(deps.scroll).toHaveBeenCalledTimes(1)
  expect(jumps.seeking()).toBe(7)
  await clock.advance(0.25)
  expect(deps.scroll).toHaveBeenCalledTimes(2)
  expect(deps.scroll).toHaveBeenLastCalledWith(SESSION, msgID(7))
  await clock.advance(0.25)
  expect(jumps.seeking()).toBeUndefined()
  await clock.advance(10)
  expect(deps.scroll).toHaveBeenCalledTimes(2)
  expect(deps.toast).not.toHaveBeenCalled()
  expect(clock.pending()).toBe(0)
})

test("a loaded message the app never puts on top (the last screenful) ends quietly after one more scroll", async () => {
  const { clock, deps, jumps } = jumper(1, 0)
  jumps.jump(SESSION, msgID(7), 7, msgID(6))
  await clock.advance(1)
  expect(deps.scroll).toHaveBeenCalledTimes(2)
  expect(jumps.seeking()).toBeUndefined()
  await clock.advance(30)
  expect(deps.scroll).toHaveBeenCalledTimes(2)
  expect(deps.toast).not.toHaveBeenCalled()
  expect(clock.pending()).toBe(0)
})

test("a user who scrolls away before the one more scroll is not pulled back", async () => {
  const { clock, deps, jumps } = jumper(1, 0)
  jumps.jump(SESSION, msgID(7), 7, msgID(6))
  await clock.advance(0.25)
  // The app read the message above the target; then the user scrolled somewhere else.
  deps.active = () => msgID(20)
  await clock.advance(1)
  expect(deps.scroll).toHaveBeenCalledTimes(1)
  expect(jumps.seeking()).toBeUndefined()
  await clock.advance(30)
  expect(deps.scroll).toHaveBeenCalledTimes(1)
  expect(deps.toast).not.toHaveBeenCalled()
  expect(clock.pending()).toBe(0)
})

test("the one more scroll still runs while the app reads where the jump started", async () => {
  const { clock, deps, jumps } = jumper(1, 0)
  deps.active = () => msgID(30)
  jumps.jump(SESSION, msgID(7), 7, msgID(6))
  await clock.advance(1)
  expect(deps.scroll).toHaveBeenCalledTimes(2)
  expect(jumps.seeking()).toBeUndefined()
})

test("a jump that never lands toasts once and stops after 3 calls", async () => {
  const { clock, deps, jumps } = jumper(0)
  jumps.jump(SESSION, msgID(1), 1)
  await clock.advance(5.75)
  expect(deps.toast).not.toHaveBeenCalled()
  await clock.advance(0.25)
  expect(deps.scroll).toHaveBeenCalledTimes(3)
  expect(deps.toast).toHaveBeenCalledTimes(1)
  expect(deps.toast).toHaveBeenCalledWith("Couldn't go to message 1.")
  expect(jumps.seeking()).toBeUndefined()
  expect(clock.pending()).toBe(0)
  await clock.advance(30)
  expect(deps.scroll).toHaveBeenCalledTimes(3)
  expect(deps.toast).toHaveBeenCalledTimes(1)
})

test("another jump or cancel stops the one under way without a toast", async () => {
  const { clock, deps, jumps } = jumper(0)
  jumps.jump(SESSION, msgID(1), 1)
  jumps.jump(SESSION, msgID(2), 2)
  expect(jumps.seeking()).toBe(2)
  jumps.cancel()
  expect(jumps.seeking()).toBeUndefined()
  await clock.advance(30)
  expect(deps.scroll).toHaveBeenCalledTimes(2)
  expect(deps.toast).not.toHaveBeenCalled()
})

test("a scroll that throws ends the jump quietly", async () => {
  const { clock, deps, jumps } = jumper(0)
  deps.scroll.mockImplementation(() => {
    throw new Error("Timeline is gone")
  })
  expect(() => jumps.jump(SESSION, msgID(1), 1)).not.toThrow()
  await clock.advance(30)
  expect(clock.pending()).toBe(0)
})

test("switching session cancels a jump", async () => {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(30), inbox: [] })
  fake.server.put("local", OTHER, { data: rootSession(OTHER), messages: transcript(3), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  fake.read(msgID(30))
  const props = { sessionId: SESSION, height: 823, width: 1400 }
  const root = fake.render("strip", props) as { children: unknown[] }
  expect(root).not.toBeNull()
  const square = byKey(node(root), `sq:${msgID(1)}`)!
  square.props.onPress({ kind: "press" })
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenCalledTimes(1)
  fake.route(session(OTHER))
  await fake.clock.advance(30)
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenCalledTimes(1)
  expect(fake.services.Toast.Show).not.toHaveBeenCalled()
})

test("the delay the plugin uses never throws and never calls back before it returns", async () => {
  const throwing = safeDelay({
    delay: () => {
      throw new Error("no clock")
    },
  } as never)
  expect(() => throwing(1, () => {}).cancel()).not.toThrow()
  expect(problems().get("timer")).toBe("Error: failed")

  const order: string[] = []
  const eager = safeDelay({ delay: (_seconds: number, fn: () => void) => (fn(), { cancel() {} }) } as never)
  eager(0, () => void order.push("called"))
  order.push("returned")
  await Promise.resolve()
  expect(order).toEqual(["returned", "called"])

  const clock = fakeClock()
  const delay = safeDelay(clock.task)
  const fn = vi.fn(() => {
    throw new TypeError("late")
  })
  delay(1, fn)
  const cancelled = vi.fn()
  delay(1, cancelled).cancel()
  await expect(clock.advance(2)).resolves.toBeUndefined()
  expect(fn).toHaveBeenCalledTimes(1)
  expect(cancelled).not.toHaveBeenCalled()
  expect(problems().get("timer")).toBe("TypeError: failed")
})
