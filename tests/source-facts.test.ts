import { expect, test } from "vitest"
import { modelInput, readFacts } from "../src/source/facts"
import { assistant, childSession, compaction, idle, inboxItem, msgID, rootSession, staged, system, user } from "./fixtures/api"

const SESSION = "ses_sample0000000000000000"
const PARENT = "ses_parent0000000000000000"

test("readFacts reads a session that is not a subagent's, with nothing staged or queued", () => {
  expect(readFacts(rootSession(SESSION), [])).toEqual({ child: false, pending: [] })
})

test("readFacts reads a subagent's session", () => {
  expect(readFacts(childSession(SESSION, PARENT), [])).toEqual({ child: true, pending: [] })
  expect(readFacts(rootSession(SESSION, { parentID: "" }), [])?.child).toBe(false)
})

test("readFacts reads the boundary of a staged revert", () => {
  expect(readFacts(rootSession(SESSION, { revert: staged(msgID(3)) }), [])).toEqual({ child: false, revertMessageID: msgID(3), pending: [] })
})

test("readFacts reads the queued prompts and ignores other inbox items", () => {
  const inbox = [inboxItem(msgID(8), SESSION, "Sample queued"), { ...inboxItem(msgID(9), SESSION), type: "compaction" }, null]
  expect(readFacts(rootSession(SESSION), inbox)?.pending).toEqual([{ id: msgID(8), delivery: "queue", text: "Sample queued" }])
})

test("readFacts is undefined when it cannot be sure", () => {
  const { id: _, ...noID } = rootSession(SESSION)
  for (const session of [undefined, null, "session", [], noID, rootSession(SESSION, { id: 7 }), rootSession(SESSION, { parentID: 42 }), rootSession(SESSION, { parentID: null })]) {
    expect(readFacts(session, [])).toBeUndefined()
  }
  for (const revert of [null, "staged", {}, { messageID: 3 }, { messageID: 'x"]{}' }]) {
    expect(readFacts(rootSession(SESSION, { revert }), [])).toBeUndefined()
  }
  for (const inbox of [undefined, null, {}, { data: [] }]) expect(readFacts(rootSession(SESSION), inbox)).toBeUndefined()
})

test("modelInput takes users and compactions in list order and the facts", () => {
  const list = [user(msgID(2), 1), assistant(msgID(2, "a"), 2), idle(msgID(2, "i"), 3), system(msgID(3, "s"), 4), compaction(msgID(4, "c"), 5, "completed", "auto"), user(msgID(1), 6), user("bad id!", 7)]
  const facts = { child: false, revertMessageID: msgID(1), pending: [{ id: msgID(9), delivery: "queue" as const, text: "Sample queued" }] }
  expect(modelInput(list, facts)).toEqual({
    users: [
      { id: msgID(2), created: 1, text: "Sample question", files: 0 },
      { id: msgID(1), created: 6, text: "Sample question", files: 0 },
    ],
    compactions: [{ id: msgID(4, "c"), created: 5, status: "completed", reason: "auto" }],
    pending: facts.pending,
    revertMessageID: msgID(1),
    child: false,
  })
  expect(modelInput([], { child: true, pending: [] })).toEqual({ users: [], compactions: [], pending: [], child: true })
})
