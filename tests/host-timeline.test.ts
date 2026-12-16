// @vitest-environment jsdom
import { expect, test, vi } from "vitest"
import { findTimeline, measure, RAIL_GAP, watch } from "../src/host/timeline"
import { makeTimeline, turns } from "./fixtures/timeline"

test("finds the pieces from an anchor in the header", () => {
  const fixture = makeTimeline({ rows: turns(["msg_1"]) })
  const timeline = findTimeline(fixture.anchor)!
  expect(timeline.root).toBe(fixture.root)
  expect(timeline.viewport).toBe(fixture.viewport)
  expect(timeline.visible).toBe(fixture.visible)
  expect(timeline.pane).toBe(fixture.pane)
})

test.each(["scroll", "viewport", "visible"] as const)("returns undefined, without throwing, when the %s piece is missing", (piece) => {
  const fixture = makeTimeline({ omit: [piece] })
  expect(findTimeline(fixture.anchor)).toBeUndefined()
})

test("returns undefined for an anchor that is not in the document", () => {
  makeTimeline()
  expect(findTimeline(document.createElement("span"))).toBeUndefined()
})

test("measure puts the box inside the visible area, under the title, the same distance from either edge", () => {
  const fixture = makeTimeline({ rows: turns(["msg_1"]) })
  const box = measure(findTimeline(fixture.anchor)!)
  expect(box.top).toBe(44 + 64 + RAIL_GAP)
  expect(box.height).toBe(611 - 64 - 2 * RAIL_GAP)
  expect(box.left).toBe(8 + RAIL_GAP)
  expect(box.right).toBe(1280 - 1272 + RAIL_GAP)
})

test("measure reports the free room on each side of the text column", () => {
  const fixture = makeTimeline({ rows: turns(["msg_1"]) })
  const box = measure(findTimeline(fixture.anchor)!)
  expect(box.roomLeft).toBe(268 - 8)
  expect(box.roomRight).toBe(1272 - 1012)
})

test("measure follows a pane that got narrower", () => {
  const fixture = makeTimeline({ rows: turns(["msg_1"]), pane: { left: 8, top: 44, width: 456, height: 711 }, columnWidth: 456 })
  const box = measure(findTimeline(fixture.anchor)!)
  expect(box.left).toBe(8 + RAIL_GAP)
  expect(box.right).toBe(1280 - 464 + RAIL_GAP)
  expect(box.roomLeft).toBe(0)
  expect(box.roomRight).toBe(0)
})

test("measure works without a title or rows", () => {
  const fixture = makeTimeline({ omit: ["title"] })
  const box = measure(findTimeline(fixture.anchor)!)
  expect(box.top).toBe(44 + RAIL_GAP)
  expect(box.roomLeft).toBe(0)
  expect(box.roomRight).toBe(0)
})

test("watch reports scrolling and resizing once per frame, and stops when asked", async () => {
  const fixture = makeTimeline({ rows: turns(["msg_1"]) })
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback))
  vi.stubGlobal("cancelAnimationFrame", () => {})
  const changed = vi.fn()
  const stop = watch(findTimeline(fixture.anchor)!, changed)
  fixture.viewport.dispatchEvent(new Event("scroll"))
  fixture.viewport.dispatchEvent(new Event("scroll"))
  window.dispatchEvent(new Event("resize"))
  expect(frames).toHaveLength(1)
  frames.splice(0).forEach((frame) => frame(0))
  expect(changed).toHaveBeenCalledTimes(1)
  stop()
  fixture.viewport.dispatchEvent(new Event("scroll"))
  expect(frames).toHaveLength(0)
  vi.unstubAllGlobals()
})
