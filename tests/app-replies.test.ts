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
})

test.each([session("two"), session("one", "remote")])("routing to %o forgets historical previews", (next) => {
  const { fake, load, replies } = setup()
  load(pair(1))
  load([])
  expect(replies.previewOf(msgID(1))).toBe("Answer 1")
  fake.route(next)
  expect(replies.previewOf(msgID(1))).toBeUndefined()
})
