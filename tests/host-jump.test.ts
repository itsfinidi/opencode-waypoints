// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { health, jump, resetHealth, STEP_LIMIT } from "../src/host/jump"
import { fakeHost, finish, id, PATH } from "./fixtures/host"

const KEY = "sidecar\nses_1"
const never = () => new AbortController().signal
let current: ReturnType<typeof fakeHost> | undefined
const make = (options?: Parameters<typeof fakeHost>[0]) => (current = fakeHost(options))

beforeEach(() => {
  vi.useFakeTimers()
  resetHealth()
})
afterEach(() => {
  current?.dispose()
  current = undefined
  vi.useRealTimers()
})

test("pages history until the target is loaded, then navigates to it once", async () => {
  const fake = make({ loaded: 5, page: 5, scrollTop: 29 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(12), steps: -18 }, never()))
  expect(result).toBe("arrived")
  expect(fake.loads).toBe(3)
  expect(fake.hashClicks()).toEqual([`${PATH}#message-${id(12)} replace noscroll`])
  expect(fake.numberInView()).toBe(12)
  expect(health.jumpLink).toBe("ok")
})

test("clears the anchor before every navigation, so the same target works twice", async () => {
  const fake = make()
  await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 7 }, never()))
  fake.show(20)
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: -12 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([`${PATH} replace noscroll`, `${PATH}#message-${id(8)} replace noscroll`, `${PATH} replace noscroll`, `${PATH}#message-${id(8)} replace noscroll`])
})

test("arrives without navigating when the row is already under the header", async () => {
  const fake = make({ scrollTop: 7 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 0 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([])
})

test("navigates when the row is on screen but not at the top", async () => {
  const fake = make({ scrollTop: 5 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 2 }, never()))
  expect(result).toBe("arrived")
  expect(fake.hashClicks()).toHaveLength(1)
  expect(fake.numberInView()).toBe(8)
})

test("the last message counts as arrived when the session cannot scroll further", async () => {
  const fake = make({ followsLinks: false, scrollTop: 0 })
  fake.fixture.scrollTop = fake.fixture.viewport.scrollHeight
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(30), steps: 0 }, never()))
  expect(result).toBe("arrived")
})

test("falls back to stepping when the link does not bring the row", async () => {
  const fake = make({ followsLinks: false, stepsMove: true, scrollTop: 3 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(9), steps: 5 }, never()))
  expect(result).toBe("arrived")
  expect(fake.commands).toEqual(Array(5).fill("message.next"))
  expect(health.jumpLink).toBe("missing")
  expect(health.commands).toBe("ok")
})

test("steps backwards for an earlier message", async () => {
  const fake = make({ followsLinks: false, stepsMove: true, scrollTop: 9 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(7), steps: -3 }, never()))
  expect(result).toBe("arrived")
  expect(fake.commands).toEqual(Array(3).fill("message.previous"))
})

test("gives up as failed after the step limit", async () => {
  const fake = make({ followsLinks: false, stepsMove: false, scrollTop: 0 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(16), steps: 500 }, never()), 120_000)
  expect(result).toBe("failed")
  expect(fake.commands).toHaveLength(STEP_LIMIT)
  expect(health.commands).toBe("missing")
})

test("stops stepping when the app refuses the command", async () => {
  const fake = make({ followsLinks: false, stepsReturn: false, scrollTop: 0 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(16), steps: 15 }, never()))
  expect(result).toBe("failed")
  expect(fake.commands).toHaveLength(1)
})

test("fails when the message cannot be loaded", async () => {
  const fake = make()
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: "msg_gone", steps: 0 }, never()))
  expect(result).toBe("failed")
  expect(fake.clicks).toEqual([])
})

test("is cancelled when the session changes mid-jump", async () => {
  const fake = make({ loaded: 5, page: 5, scrollTop: 29 * 155 })
  fake.whenLoading(() => fake.switchSession())
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(3), steps: -27 }, never()))
  expect(result).toBe("cancelled")
  expect(fake.clicks).toEqual([])
})

test("is cancelled when the session is already another one", async () => {
  const fake = make()
  fake.switchSession()
  expect(await finish(jump(fake.host, { sessionKey: KEY, id: id(3), steps: 0 }, never()))).toBe("cancelled")
})

test("is cancelled when aborted while paging", async () => {
  const fake = make({ loaded: 5, page: 5, scrollTop: 29 * 155 })
  const controller = new AbortController()
  fake.whenLoading(() => controller.abort())
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(3), steps: -27 }, controller.signal))
  expect(result).toBe("cancelled")
  expect(fake.clicks).toEqual([])
})

test("is cancelled when aborted while waiting for the row", async () => {
  const fake = make({ followsLinks: false, scrollTop: 0 })
  const controller = new AbortController()
  const pending = jump(fake.host, { sessionKey: KEY, id: id(16), steps: 15 }, controller.signal)
  await vi.advanceTimersByTimeAsync(500)
  controller.abort()
  expect(await finish(pending)).toBe("cancelled")
  expect(fake.commands).toEqual([])
})

test("the temporary link never stays in the document", async () => {
  const fake = make()
  await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 7 }, never()))
  expect(document.querySelectorAll("a")).toHaveLength(0)
})

test("never touches location or history", async () => {
  const push = vi.spyOn(history, "pushState")
  const replace = vi.spyOn(history, "replaceState")
  const before = location.href
  const fake = make()
  await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 7 }, never()))
  expect(push).not.toHaveBeenCalled()
  expect(replace).not.toHaveBeenCalled()
  expect(location.href).toBe(before)
})

test("fails, without throwing, when the timeline is not there", async () => {
  const fake = make()
  fake.fixture.root.remove()
  expect(await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 0 }, never()))).toBe("failed")
})
