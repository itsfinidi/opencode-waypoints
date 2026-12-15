// @vitest-environment jsdom
import { expect, test } from "vitest"
import { turnInView } from "../src/host/active"
import { findTimeline } from "../src/host/timeline"
import { makeTimeline, turns } from "./fixtures/timeline"

const ids = ["msg_1", "msg_2", "msg_3", "msg_4", "msg_5", "msg_6", "msg_7", "msg_8"]
// Each turn is 155 px: prompt 65, reply 60, gap 30. Prompt n starts at 64 + (n - 1) * 155.
const at = (scrollTop: number) => {
  const fixture = makeTimeline({ rows: turns(ids), scrollTop })
  return turnInView(findTimeline(fixture.anchor)!)
}

test("the first row under the title wins", () => {
  expect(at(155)).toBe("msg_2")
})

test("a prompt that was just jumped to, right under the title, is the one in view", () => {
  expect(at(2 * 155)).toBe("msg_3")
})

test("an assistant row reports its turn's id", () => {
  expect(at(155 + 80)).toBe("msg_2")
})

test("a row with only a sliver left under the title does not count", () => {
  expect(at(155 + 65 + 60 - 4)).toBe("msg_3")
})

test("a gap before a turn is skipped", () => {
  expect(at(155 + 65 + 60 + 10)).toBe("msg_3")
})

test("within 12 px of the end reports end", () => {
  const fixture = makeTimeline({ rows: turns(ids) })
  fixture.scrollTop = fixture.viewport.scrollHeight - fixture.viewport.clientHeight - 11
  expect(turnInView(findTimeline(fixture.anchor)!)).toBe("end")
})

test("content shorter than the viewport reports end", () => {
  const fixture = makeTimeline({ rows: turns(["msg_1"]) })
  expect(turnInView(findTimeline(fixture.anchor)!)).toBe("end")
})

test("no rows reports undefined", () => {
  const fixture = makeTimeline({ rows: [], scrollHeight: 5000, scrollTop: 100 })
  expect(turnInView(findTimeline(fixture.anchor)!)).toBeUndefined()
})
