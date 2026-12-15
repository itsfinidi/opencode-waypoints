// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { resetHealth } from "../src/host/jump"
import { capture, restore } from "../src/host/position"
import { fakeHost, finish, id, PATH } from "./fixtures/host"

let current: ReturnType<typeof fakeHost> | undefined
const make = (options?: Parameters<typeof fakeHost>[0]) => (current = fakeHost(options))
const never = () => new AbortController().signal
beforeEach(() => {
  vi.useFakeTimers()
  resetHealth()
})
afterEach(() => {
  current?.dispose()
  current = undefined
  vi.useRealTimers()
})

test("capture at the end records end", () => {
  const fake = make()
  fake.fixture.scrollTop = fake.fixture.viewport.scrollHeight
  expect(capture(fake.host.timeline()!)).toEqual({ kind: "end" })
})

test("capture mid-reply records the row, its turn and its offset", () => {
  const fake = make({ scrollTop: 4 * 155 + 80 })
  expect(capture(fake.host.timeline()!)).toEqual({ kind: "row", turnID: id(5), key: `assistant-part:${id(5)}`, offset: -15 })
})

test("capture with nothing mounted records end", () => {
  const fake = make()
  fake.fixture.setRows([])
  expect(capture(fake.host.timeline()!)).toEqual({ kind: "end" })
})

test("restore of end scrolls the viewport to the bottom", async () => {
  const fake = make({ scrollTop: 300 })
  const result = await finish(restore(fake.host, { kind: "end" }, never()))
  expect(result).toBe("arrived")
  expect(fake.fixture.scrollTop).toBe(fake.fixture.viewport.scrollHeight - fake.fixture.viewport.clientHeight)
})

test("restore of a mounted row puts it back at the same height", async () => {
  const fake = make({ scrollTop: 4 * 155 + 80 })
  const point = capture(fake.host.timeline()!)
  fake.show(12)
  const result = await finish(restore(fake.host, point, never()))
  expect(result).toBe("arrived")
  expect(fake.fixture.scrollTop).toBe(4 * 155 + 80)
  expect(fake.clicks).toEqual([])
})

test("restore of a row that is not mounted jumps to its turn first", async () => {
  const fake = make({ scrollTop: 4 * 155 + 80 })
  const point = capture(fake.host.timeline()!)
  fake.show(20)
  // The virtual list has dropped the row; the app mounts it again when it follows the link.
  const dropped = fake.fixture.viewport.querySelector<HTMLElement>(`[data-timeline-key="${(point as { key: string }).key}"]`)!
  const layer = dropped.parentElement!
  dropped.remove()
  const remount = (event: MouseEvent) => {
    if ((event.target as HTMLAnchorElement).getAttribute("href")?.includes("#message-")) layer.append(dropped)
  }
  document.addEventListener("click", remount)
  const result = await finish(restore(fake.host, point, never()))
  document.removeEventListener("click", remount)
  expect(result).toBe("arrived")
  expect(fake.hashClicks()).toEqual([`${PATH}#message-${id(5)} replace noscroll`])
  expect(fake.fixture.scrollTop).toBe(4 * 155 + 80)
})

test("restore is cancelled when the session changed", async () => {
  const fake = make({ scrollTop: 4 * 155 + 80 })
  const point = capture(fake.host.timeline()!)
  fake.switchSession()
  expect(await finish(restore(fake.host, point, never(), "sidecar\nses_1"))).toBe("cancelled")
})
