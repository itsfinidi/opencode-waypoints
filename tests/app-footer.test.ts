import { expect, test } from "vitest"
import { startWindow } from "../src/app/window"
import { assistant, childSession, msgID, rootSession, transcript, unreachable } from "./fixtures/api"
import { fakeCtx, session } from "./fixtures/ctx"
import { node } from "./fixtures/ui"

const SESSION = "ses_sampleA000000000000000"
const OTHER = "ses_sampleB000000000000000"

/** A window showing `SESSION`, started, with the whole conversation loaded; `flush` lets its list arrive. */
function opened(data: unknown = rootSession(SESSION), loaded = true, messages = transcript(3)) {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data, messages, inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  if (loaded) fake.loadTranscript(SESSION, messages)
  return fake
}

const footer = (fake: ReturnType<typeof fakeCtx>, messageId: string, sessionId = SESSION) => fake.render("answer", { messageId, sessionId }) as ReturnType<typeof node> | null

test("footer shows the question's number under a reply", async () => {
  const fake = opened()
  await fake.clock.flush()
  expect(fake.slots.find((slot) => slot.id === "answer")!.at).toBe("session.message.footer")
  const text = footer(fake, msgID(2, "a"))!
  expect(text.content).toBe("↑ #2")
  expect(text.props).toMatchObject({ size: 10, color: "text-weak" })
  expect(footer(fake, msgID(3, "a"))!.content).toBe("↑ #3")
  // Nothing under a question, a message the list does not have, or another session's reply.
  expect(footer(fake, msgID(2))).toBeNull()
  expect(footer(fake, "msg_not_in_the_list")).toBeNull()
  expect(footer(fake, msgID(2, "a"), OTHER)).toBeNull()
})

test("footer reads the question from the conversation the app has loaded, and follows it", async () => {
  const fake = opened(rootSession(SESSION), false)
  await fake.clock.flush()
  // The list is complete, but the app has not loaded the conversation: no number is guessed.
  expect(footer(fake, msgID(2, "a"))).toBeNull()
  fake.loadTranscript(SESSION, transcript(3))
  expect(footer(fake, msgID(2, "a"))!.content).toBe("↑ #2")
})

test("footer gives no number to a reply whose question is not loaded", async () => {
  const fake = opened(rootSession(SESSION), false)
  await fake.clock.flush()
  // The app loaded the end of the session first: it starts with reply 2.
  fake.loadTranscript(SESSION, transcript(3).slice(4))
  expect(footer(fake, msgID(2, "a"))).toBeNull()
  expect(footer(fake, msgID(3, "a"))!.content).toBe("↑ #3")
})

test("footer has no number for a later step of a reply: the app shows the footer under the first", async () => {
  const list = transcript(3)
  // Reply 2 took two steps: a tool call, then its text.
  list.splice(5, 0, assistant(msgID(2, "b"), 1797521845340))
  const fake = opened(rootSession(SESSION), true, list)
  await fake.clock.flush()
  expect(footer(fake, msgID(2, "a"))!.content).toBe("↑ #2")
  expect(footer(fake, msgID(2, "b"))).toBeNull()
})

test("footer hidden when numbers are off", async () => {
  const fake = opened()
  await fake.clock.flush()
  fake.store.Value("settings", {}).Set({ strip: true, numbers: false })
  expect(footer(fake, msgID(2, "a"))).toBeNull()
  fake.store.Value("settings", {}).Set({ strip: false, numbers: true })
  expect(footer(fake, msgID(2, "a"))!.content).toBe("↑ #2")
})

test("footer hidden in a child session", async () => {
  const fake = opened(childSession(SESSION, OTHER))
  await fake.clock.flush()
  expect(footer(fake, msgID(2, "a"))).toBeNull()
})

test("footer hidden before the list is complete", async () => {
  const fake = opened()
  expect(footer(fake, msgID(2, "a"))).toBeNull()
  await fake.clock.flush()
  expect(footer(fake, msgID(2, "a"))).not.toBeNull()
  // A refresh that fails hides the numbers until a list arrives again.
  fake.server.RequestAsync.mockImplementation(async (_method, path) => ({ text: "", ...unreachable(path) }))
  fake.services.Server.Connected.emit(true)
  expect(footer(fake, msgID(2, "a"))).toBeNull()
  await fake.clock.flush()
  expect(footer(fake, msgID(2, "a"))).toBeNull()
})

test("footer hidden after a switch until the new session's list arrives", async () => {
  const fake = opened()
  fake.server.put("local", OTHER, { data: rootSession(OTHER), messages: transcript(3), inbox: [] })
  await fake.clock.flush()
  fake.route(session(OTHER))
  fake.loadTranscript(OTHER, transcript(3))
  expect(footer(fake, msgID(2, "a"))).toBeNull()
  expect(footer(fake, msgID(2, "a"), OTHER)).toBeNull()
  await fake.clock.flush()
  expect(footer(fake, msgID(2, "a"), OTHER)!.content).toBe("↑ #2")
})
