import { expect, test, vi } from "vitest"
import { trackReplies } from "../src/app/replies"
import { trackSession } from "../src/app/session"
import type { Feed } from "../src/source/feed"
import { msgID } from "./fixtures/api"
import { fakeCtx, session } from "./fixtures/ctx"

const pair = (n: number, text = `Answer ${n}`, completed = true) => [
  { role: "user", messageId: msgID(n) },
  { role: "assistant", messageId: msgID(n, "a"), text, completed },
]

function setup() {
  const fake = fakeCtx()
  fake.route(session("one"))
  const tracker = trackSession(fake.ctx, { open: vi.fn(), refresh: vi.fn() } as unknown as Feed)
  const replies = trackReplies(fake.ctx, tracker)
  tracker.start()
  const load = (turns: unknown[]) => {
    fake.services.Timeline.Turns.mockReturnValue(turns)
    fake.services.Timeline.Changed.emit()
  }
  return { fake, replies, load }
}

test("only the latest 100 finished previews survive unloading; numbers still require loaded pairs", () => {
  const { load, replies } = setup()
  load(Array.from({ length: 101 }, (_, i) => pair(i + 1)).flat())
  expect(replies.previewOf(msgID(1))).toBe("Answer 1")
  load([])
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  expect(replies.previewOf(msgID(2))).toBe("Answer 2")
  expect(replies.previewOf(msgID(101))).toBe("Answer 101")
  expect(replies.questionOf(msgID(101, "a"))).toBeUndefined()
})

test("loaded text wins, notifies on a text-only change and never caches unfinished replies", () => {
  const { load, replies } = setup()
  load(pair(1))
  load([])
  load(pair(1, "Working", false))
  expect(replies.previewOf(msgID(1))).toBe("Working")
  load([])
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  load(pair(1, "Working", false))
  const changed = vi.fn()
  replies.onChange(changed)
  load(pair(1, "Done"))
  expect(changed).toHaveBeenCalledOnce()
  expect(replies.previewOf(msgID(1))).toBe("Done")
})

test("a reply reassigned to another question invalidates the historical association", () => {
  const { load, replies } = setup()
  load(pair(1))
  load([])
  load([pair(2)[0], pair(1, "Reassigned")[1]])
  expect(replies.questionOf(msgID(1, "a"))).toBe(msgID(2))
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  expect(replies.previewOf(msgID(2))).toBe("Reassigned")
  load([])
  expect(replies.previewOf(msgID(1))).toBeUndefined()
})

test("a missing or malformed reply cannot reuse an old preview", () => {
  const { load, replies } = setup()
  load(pair(1))
  expect(replies.previewOf(msgID(1))).toBe("Answer 1")
  load([pair(1)[0], { role: "user", messageId: "bad/id" }, pair(2)[1]])
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  load([])
  expect(replies.previewOf(msgID(1))).toBeUndefined()
})

test.each(["session.revert.staged", "session.revert.cleared", "session.revert.committed"])("%s clears only previews of the routed session", (type) => {
  const { fake, load, replies } = setup()
  load(pair(1))
  load(pair(2))
  fake.events.emit({ type, data: { sessionID: "other" } })
  expect(replies.previewOf(msgID(1))).toBe("Answer 1")
  fake.events.emit({ type, data: { sessionID: "one" } })
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  expect(replies.previewOf(msgID(2))).toBeUndefined()
  // Changed can fire again while the old transcript is still being displayed.
  load(pair(2))
  expect(replies.previewOf(msgID(2))).toBeUndefined()
  load([])
  expect(replies.previewOf(msgID(2))).toBeUndefined()
  load(pair(2))
  expect(replies.previewOf(msgID(2))).toBeUndefined()
  load([pair(2)[0], { ...pair(2, "New reply")[1], messageId: msgID(2, "b") }])
  expect(replies.previewOf(msgID(2))).toBe("New reply")
  load([])
  expect(replies.previewOf(msgID(2))).toBe("New reply")
})

test("a late snapshot of an unloaded reply cannot repopulate history after undo", () => {
  const { fake, load, replies } = setup()
  load(pair(1))
  load([])
  fake.events.emit({ type: "session.revert.staged", data: { sessionID: "one" } })
  load(pair(1))
  load([])
  expect(replies.previewOf(msgID(1))).toBeUndefined()
})

test("paging the start of the old timeline is not evidence that undo has reached the end", () => {
  const { fake, load, replies } = setup()
  load(pair(2))
  fake.events.emit({ type: "session.revert.staged", data: { sessionID: "one" } })
  load([...pair(1), ...pair(2)])
  load([])
  expect(replies.previewOf(msgID(2))).toBeUndefined()
})

test("undo and redo can show the surviving and restored replies once the timeline changes", () => {
  const { fake, load, replies } = setup()
  const both = [...pair(1), ...pair(2)]
  load(both)
  fake.events.emit({ type: "session.revert.staged", data: { sessionID: "one" } })
  load(pair(1))
  expect(replies.previewOf(msgID(1))).toBe("Answer 1")
  expect(replies.previewOf(msgID(2))).toBeUndefined()
  fake.events.emit({ type: "session.revert.cleared", data: { sessionID: "one" } })
  load(both)
  expect(replies.previewOf(msgID(2))).toBe("Answer 2")
})

test.each([session("two"), session("one", "remote")])("routing to %o forgets historical previews", (next) => {
  const { fake, load, replies } = setup()
  load(pair(1))
  load([])
  expect(replies.previewOf(msgID(1))).toBe("Answer 1")
  fake.route(next)
  expect(replies.previewOf(msgID(1))).toBeUndefined()
})

test("a server switch cannot adopt the previous server's still loaded timeline", () => {
  const { fake, load, replies } = setup()
  load(pair(1, "Local"))
  fake.route(session("one", "remote"))
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  expect(replies.questionOf(msgID(1, "a"))).toBeUndefined()
  load(pair(1, "Local"))
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  fake.route(null)
  fake.route(session("one", "remote"))
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  load([])
  expect(replies.previewOf(msgID(1))).toBeUndefined()
  load(pair(1, "Remote"))
  expect(replies.previewOf(msgID(1))).toBe("Remote")
  fake.route(null)
  fake.route(session("one"))
  expect(replies.previewOf(msgID(1))).toBeUndefined()
})
