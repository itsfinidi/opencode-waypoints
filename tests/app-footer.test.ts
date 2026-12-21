import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { problems } from "../src/app/guard"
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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
/** When question `n` of `transcript(3)` was asked. */
const asked = (n: number) => 1797521844324 + (n - 1) * 1000
const day = asked(1)
/** A local time on the day of the transcript, `days` later. */
const onDay = (days: number, hours = 12, minutes = 0, seconds = 0) => {
  const at = new Date(day)
  return new Date(at.getFullYear(), at.getMonth(), at.getDate() + days, hours, minutes, seconds)
}
/** The time of question `n`, written as the app writes it on the same day, another day of the year or another year. */
const time = (n: number, style: "today" | "year" | "other" = "today") => {
  const at = new Date(asked(n))
  const clock = `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`
  const date = `${MONTHS[at.getMonth()]} ${at.getDate()}`
  return style === "today" ? clock : style === "year" ? `${date}, ${clock}` : `${date}, ${at.getFullYear()}, ${clock}`
}

// Only `Date` is faked: the task clock is the fake context's own, and `flush` needs real timers.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(onDay(0))
})
afterEach(() => void vi.useRealTimers())

const footer = (fake: ReturnType<typeof fakeCtx>, messageId: string, sessionId = SESSION) => fake.render("answer", { messageId, sessionId }) as ReturnType<typeof node> | null

test("footer shows the question's number and time under a reply", async () => {
  const fake = opened()
  await fake.clock.flush()
  expect(fake.slots.find((slot) => slot.id === "answer")!.at).toBe("session.message.footer")
  const text = footer(fake, msgID(2, "a"))!
  expect(text.content).toBe(`↑ #2 · ${time(2)}`)
  expect(text.props).toMatchObject({ size: 10, color: "text-weak" })
  expect(footer(fake, msgID(3, "a"))!.content).toBe(`↑ #3 · ${time(3)}`)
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
  expect(footer(fake, msgID(2, "a"))!.content).toBe(`↑ #2 · ${time(2)}`)
})

test("footer gives no number to a reply whose question is not loaded", async () => {
  const fake = opened(rootSession(SESSION), false)
  await fake.clock.flush()
  // The app loaded the end of the session first: it starts with reply 2.
  fake.loadTranscript(SESSION, transcript(3).slice(4))
  expect(footer(fake, msgID(2, "a"))).toBeNull()
  expect(footer(fake, msgID(3, "a"))!.content).toBe(`↑ #3 · ${time(3)}`)
})

test("footer has no number for a later step of a reply: the app shows the footer under the first", async () => {
  const list = transcript(3)
  // Reply 2 took two steps: a tool call, then its text.
  list.splice(5, 0, assistant(msgID(2, "b"), 1797521845340))
  const fake = opened(rootSession(SESSION), true, list)
  await fake.clock.flush()
  expect(footer(fake, msgID(2, "a"))!.content).toBe(`↑ #2 · ${time(2)}`)
  expect(footer(fake, msgID(2, "b"))).toBeNull()
})

test("footer hidden when numbers are off", async () => {
  const fake = opened()
  await fake.clock.flush()
  fake.store.Value("settings", {}).Set({ strip: true, numbers: false })
  expect(footer(fake, msgID(2, "a"))).toBeNull()
  fake.store.Value("settings", {}).Set({ strip: false, numbers: true })
  expect(footer(fake, msgID(2, "a"))!.content).toBe(`↑ #2 · ${time(2)}`)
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
  expect(footer(fake, msgID(2, "a"), OTHER)!.content).toBe(`↑ #2 · ${time(2)}`)
})

test("footer gives the date of a question asked another day, and the year of one asked another year", async () => {
  const fake = opened()
  await fake.clock.flush()
  vi.setSystemTime(onDay(1))
  expect(footer(fake, msgID(2, "a"))!.content).toBe(`↑ #2 · ${time(2, "year")}`)
  vi.setSystemTime(onDay(400))
  expect(footer(fake, msgID(2, "a"))!.content).toBe(`↑ #2 · ${time(2, "other")}`)
})

test("footer keeps the number alone when the app cannot write the time", async () => {
  const fake = opened()
  ;(fake.ctx.GetService("I18n") as { Date: unknown }).Date = () => {
    throw new Error("no date")
  }
  await fake.clock.flush()
  expect(footer(fake, msgID(2, "a"))!.content).toBe("↑ #2")
})

test("footer day: the time gains its date within a minute of the day changing, without another event", async () => {
  vi.setSystemTime(onDay(0, 23, 55))
  const fake = opened()
  await fake.clock.flush()
  const changed = fake.signalOf("answer")!
  expect(footer(fake, msgID(2, "a"))!.content).toBe(`↑ #2 · ${time(2)}`)

  // Minutes go by on the same day: nothing to draw again.
  const before = changed.Version()
  for (let minute = 1; minute <= 4; minute++) {
    vi.setSystemTime(onDay(0, 23, 55 + minute))
    await fake.clock.advance(60)
  }
  expect(changed.Version()).toBe(before)

  // Midnight passes: the next check, at most a minute later, draws again, once.
  vi.setSystemTime(onDay(1, 0, 0, 1))
  await fake.clock.advance(60)
  expect(changed.Version()).toBe(before + 1)
  expect(footer(fake, msgID(2, "a"))!.content).toBe(`↑ #2 · ${time(2, "year")}`)
  await fake.clock.advance(5 * 60)
  expect(changed.Version()).toBe(before + 1)
})

test("footer day: after sleeping through several midnights, or a clock set back, it draws again", async () => {
  const fake = opened()
  await fake.clock.flush()
  const changed = fake.signalOf("answer")!
  const before = changed.Version()
  // The machine slept for days: its timers did not count them, the next check sees the new day.
  vi.setSystemTime(onDay(3, 9))
  await fake.clock.advance(60)
  expect(changed.Version()).toBe(before + 1)
  // The clock or the time zone goes back a day.
  vi.setSystemTime(onDay(2, 23))
  await fake.clock.advance(60)
  expect(changed.Version()).toBe(before + 2)
  // Back on the day of the question: the time stands alone again.
  vi.setSystemTime(onDay(0, 18))
  await fake.clock.advance(60)
  expect(changed.Version()).toBe(before + 3)
  expect(footer(fake, msgID(2, "a"))!.content).toBe(`↑ #2 · ${time(2)}`)
})

test("footer day: no check after the window goes", async () => {
  const fake = opened()
  await fake.clock.flush()
  const changed = fake.signalOf("answer")!
  const before = changed.Version()
  const pending = fake.clock.pending()
  fake.Disposing.emit()
  expect(fake.clock.pending()).toBeLessThan(pending)
  vi.setSystemTime(onDay(1, 9))
  await fake.clock.advance(60 * 60)
  expect(changed.Version()).toBe(before)
  expect([...problems().keys()].filter((part) => part.startsWith("footer"))).toEqual([])
})
