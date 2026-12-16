// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { forgetAnchors, health, jump, resetHealth, STEP_LIMIT } from "../src/host/jump"
import { fakeHost, finish, id, PATH } from "./fixtures/host"

const KEY = "sidecar\nses_1"
const never = () => new AbortController().signal
const link = (number: number) => `${PATH}#message-${id(number)} replace noscroll`
let current: ReturnType<typeof fakeHost> | undefined
const make = (options?: Parameters<typeof fakeHost>[0]) => (current = fakeHost(options))

beforeEach(() => {
  vi.useFakeTimers()
  resetHealth()
  forgetAnchors()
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
  expect(fake.clicks).toEqual([link(12)])
  expect(fake.numberInView()).toBe(12)
  expect(health.jumpLink).toBe("ok")
})

test("never clears the anchor: the app would go to the end of the session", async () => {
  const fake = make()
  await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 7 }, never()))
  fake.scrollTo(20 * 155)
  await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: -12 }, never()))
  await finish(jump(fake.host, { sessionKey: KEY, id: id(3), steps: -5 }, never()))
  expect(fake.bareClicks()).toEqual([])
})

test("jumping again to the message the anchor is on goes through its neighbour", async () => {
  const fake = make()
  await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 7 }, never()))
  fake.scrollTo(20 * 155)
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: -12 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([link(8), link(9), link(8)])
  expect(fake.numberInView()).toBe(8)
})

test("the last message hops through the one before it", async () => {
  const fake = make({ count: 40 })
  await finish(jump(fake.host, { sessionKey: KEY, id: id(40), steps: 39 }, never()))
  fake.scrollTo(0)
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(40), steps: 39 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks.slice(1)).toEqual([link(39), link(40)])
})

test("finds out by itself when the app moved the anchor onto the target", async () => {
  const fake = make({ scrollTop: 20 * 155 })
  fake.setAnchor(8)
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: -12 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([link(8), link(9), link(8)])
})

test("pulls a row the app left behind the header down under it", async () => {
  const fake = make({ landing: "behindHeader", scrollTop: 20 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: -12 }, never()))
  expect(result).toBe("arrived")
  expect(fake.fixture.scrollTop).toBe(7 * 155)
})

test("arrives without navigating when the row is already under the header", async () => {
  const fake = make({ scrollTop: 7 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 0 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([])
})

test("brings a row that is on screen, but lower, to the top", async () => {
  const fake = make({ scrollTop: 5 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(8), steps: 2 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([link(8)])
  expect(fake.fixture.scrollTop).toBe(7 * 155)
})

test("the last message counts as arrived when the session cannot scroll further", async () => {
  const fake = make({ followsLinks: false })
  fake.scrollTo(fake.fixture.viewport.scrollHeight)
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(30), steps: 0 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([])
})

test("falls back to stepping when links do not bring the row", async () => {
  const fake = make({ followsLinks: false, stepsMove: true, scrollTop: 3 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(20), steps: 16 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([link(20), link(21), link(20)])
  // Stepping stops once the row is mounted; it is then put in place directly.
  expect(fake.commands.length).toBeGreaterThan(0)
  expect(fake.commands.length).toBeLessThanOrEqual(16)
  expect(new Set(fake.commands)).toEqual(new Set(["message.next"]))
  expect(fake.numberInView()).toBe(20)
  expect(health.jumpLink).toBe("missing")
  expect(health.commands).toBe("ok")
})

test("steps backwards for an earlier message", async () => {
  const fake = make({ followsLinks: false, stepsMove: true, scrollTop: 19 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(7), steps: -13 }, never()))
  expect(result).toBe("arrived")
  expect(fake.commands.length).toBeLessThanOrEqual(13)
  expect(new Set(fake.commands)).toEqual(new Set(["message.previous"]))
  expect(fake.numberInView()).toBe(7)
})

test("gives up as failed after the step limit", async () => {
  const fake = make({ followsLinks: false, stepsMove: false, scrollTop: 0 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(26), steps: 500 }, never()), 120_000)
  expect(result).toBe("failed")
  expect(fake.commands).toHaveLength(STEP_LIMIT)
  expect(health.commands).toBe("missing")
})

test("stops stepping when the app refuses the command", async () => {
  const fake = make({ followsLinks: false, stepsReturn: false, scrollTop: 0 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(26), steps: 25 }, never()))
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
  const pending = jump(fake.host, { sessionKey: KEY, id: id(26), steps: 25 }, controller.signal)
  await vi.advanceTimersByTimeAsync(300)
  controller.abort()
  expect(await finish(pending)).toBe("cancelled")
  expect(fake.clicks).toEqual([link(26)])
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

test("a link the app does not handle never navigates the window, and the jump steps instead", async () => {
  const fake = make({ interceptsLinks: false, stepsMove: true, scrollTop: 3 * 155 })
  const prevented: boolean[] = []
  const watch = (event: Event) => queueMicrotask(() => prevented.push(event.defaultPrevented))
  window.addEventListener("click", watch)
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(20), steps: 16 }, never()))
  window.removeEventListener("click", watch)
  expect(result).toBe("arrived")
  expect(fake.unhandled).toEqual([`${PATH}#message-${id(20)}`])
  expect(prevented).toEqual([true])
  expect(fake.commands.length).toBeLessThanOrEqual(16)
  expect(new Set(fake.commands)).toEqual(new Set(["message.next"]))
  expect(fake.numberInView()).toBe(20)
  expect(health.jumpLink).toBe("missing")
})

test("a route that is not a path is never followed", async () => {
  const fake = make({ stepsMove: true, scrollTop: 3 * 155 })
  fake.host.path = () => "oc://renderer/index.html"
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(20), steps: 16 }, never()))
  expect(result).toBe("arrived")
  expect(fake.clicks).toEqual([])
  expect(health.jumpLink).toBe("missing")
})

test("the user's own scrolling stops a jump instead of fighting it", async () => {
  const fake = make({ followsLinks: false, stepsMove: true, scrollTop: 0 })
  const pending = jump(fake.host, { sessionKey: KEY, id: id(26), steps: 25 }, never())
  await vi.advanceTimersByTimeAsync(300)
  fake.fixture.viewport.dispatchEvent(new WheelEvent("wheel", { deltaY: 40, bubbles: true }))
  expect(await finish(pending)).toBe("cancelled")
  expect(fake.commands).toEqual([])
  expect(fake.clicks).toEqual([link(26)])
})

test("stops stepping and puts the row in place as soon as the app has mounted it", async () => {
  // The app accepted the link without scrolling, so its previous/next commands start from the target.
  const fake = make({ followsLinks: false, stepsFromAnchor: true, scrollTop: 29 * 155 })
  const result = await finish(jump(fake.host, { sessionKey: KEY, id: id(3), steps: -27 }, never()))
  expect(result).toBe("arrived")
  expect(fake.commands).toEqual(["message.previous"])
  expect(fake.numberInView()).toBe(3)
  expect(health.commands).toBe("ok")
})
