import { expect, test } from "vitest"
import { problems } from "../src/app/guard"
import { startWindow } from "../src/app/window"
import { markKey } from "../src/model/marks"
import { childSession, inboxItem, msgID, rootSession, transcript } from "./fixtures/api"
import { fakeCtx, session } from "./fixtures/ctx"
import { node } from "./fixtures/ui"

const SESSION = "ses_sampleA000000000000000"
const OTHER = "ses_sampleB000000000000000"
const HERE = markKey("local", SESSION)

type Item = {
  menu: string
  id: string
  title: string
  when: (id: string, context?: unknown) => boolean
  enabled?: (id: string, context?: unknown) => boolean
  run: (id?: string, context?: unknown) => void
}

function opened(data: unknown = rootSession(SESSION)) {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data, messages: transcript(3), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  return fake
}

const context = (messageId: string, role = "user", sessionId = SESSION) => ({ messageId, role, sessionId, text: "Sample question" })
const items = (fake: ReturnType<typeof fakeCtx>) => fake.added.menuItems as Item[]
/** The rows the app would list for a message, by title, and whether each is enabled. */
const rows = (fake: ReturnType<typeof fakeCtx>, messageId: string, role = "user", sessionId = SESSION) =>
  items(fake)
    .filter((item) => item.when(messageId, context(messageId, role, sessionId)))
    .map((item) => [item.title, item.enabled ? item.enabled(messageId, context(messageId, role, sessionId)) : true] as const)
const row = (fake: ReturnType<typeof fakeCtx>, title: string) => items(fake).find((item) => item.title === title)!
const numberRow = (fake: ReturnType<typeof fakeCtx>, messageId: string, role = "user", sessionId = SESSION) =>
  fake.render("number", { messageId, role, sessionId, text: "Sample question" }) as ReturnType<typeof node> | null
const book = (fake: ReturnType<typeof fakeCtx>) => (fake.store.data.get("marks") as { sessions: Record<string, Record<string, string>> } | undefined)?.sessions ?? {}

const COLOURS = ["Mark red", "Mark orange", "Mark green", "Mark blue", "Mark purple"]

test("menu shows number and colours on a user message", async () => {
  const fake = opened()
  await fake.clock.flush()
  expect(fake.slots.find((slot) => slot.id === "number")!.at).toBe("session.message.menu")
  expect(numberRow(fake, msgID(2))!.content).toBe("Message #2")
  expect(items(fake).every((item) => item.menu === "session.message")).toBe(true)
  expect(rows(fake, msgID(2))).toEqual(COLOURS.map((title) => [title, true]))
  row(fake, "Mark green").run(msgID(2), context(msgID(2)))
  expect(book(fake)[HERE]).toEqual({ [msgID(2)]: "green" })
  // The colour it has is shown disabled, and it can be removed.
  expect(rows(fake, msgID(2))).toEqual([...COLOURS.map((title) => [title, title !== "Mark green"]), ["Remove mark", true]])
  row(fake, "Remove mark").run(msgID(2), context(msgID(2)))
  expect(book(fake)[HERE]).toBeUndefined()
})

test("menu absent on a reply", async () => {
  const fake = opened()
  await fake.clock.flush()
  expect(numberRow(fake, msgID(2, "a"), "assistant")).toBeNull()
  expect(rows(fake, msgID(2, "a"), "assistant")).toEqual([])
  // Nor on another session's message, nor before the list is known.
  expect(rows(fake, msgID(2), "user", OTHER)).toEqual([])
  expect(numberRow(fake, msgID(2), "user", OTHER)).toBeNull()
})

test("menu shows no number and no colour before the list is complete", async () => {
  const fake = opened()
  expect(numberRow(fake, msgID(2))).toBeNull()
  // A mark the complete list would not keep would be pruned without a word: none is offered yet.
  expect(rows(fake, msgID(2))).toEqual([])
  await fake.clock.flush()
  expect(numberRow(fake, msgID(2))!.content).toBe("Message #2")
  expect(rows(fake, msgID(2))).toHaveLength(5)
})

test("menu offers no colour on a message the list does not keep, but a mark on it can still be removed", async () => {
  const fake = opened()
  await fake.clock.flush()
  // The app may show a shell command or a note as the user's: it is not a question of the list.
  const note = msgID(2, "s")
  expect(rows(fake, note)).toEqual([])
  row(fake, "Mark red").run(note, context(note))
  expect(book(fake)[HERE]).toBeUndefined()
  // A mark already there (an older version placed it) can always be taken off.
  fake.store.Value("marks", {}).Set({ version: 1, sessions: { [HERE]: { [note]: "red" } } })
  expect(rows(fake, note)).toEqual([["Remove mark", true]])
  row(fake, "Remove mark").run(note, context(note))
  expect(book(fake)[HERE]).toBeUndefined()
})

test("menu offers colours on a queued prompt", async () => {
  const fake = fakeCtx()
  const queued = msgID(9, "q")
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(3), inbox: [inboxItem(queued, SESSION)] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(rows(fake, queued)).toHaveLength(5)
})

test("menu marks without a number in a child session", async () => {
  const fake = opened(childSession(SESSION, OTHER))
  await fake.clock.flush()
  expect(numberRow(fake, msgID(2))).toBeNull()
  expect(rows(fake, msgID(2))).toHaveLength(5)
  row(fake, "Mark blue").run(msgID(2), context(msgID(2)))
  expect(book(fake)[HERE]).toEqual({ [msgID(2)]: "blue" })
})

test("menu run never throws", async () => {
  const fake = opened()
  await fake.clock.flush()
  const value = fake.store.Value("marks", {})
  value.Set = () => {
    throw new Error("Sample question")
  }
  for (const item of items(fake)) expect(() => item.run(msgID(2), context(msgID(2)))).not.toThrow()
  expect(problems().get("menu.mark")).toBe("Error: failed")
  value.Get = () => {
    throw new Error("Sample question")
  }
  for (const item of items(fake)) {
    expect(() => item.when(msgID(2), context(msgID(2)))).not.toThrow()
    expect(() => item.enabled?.(msgID(2), context(msgID(2)))).not.toThrow()
  }
  // Odd arguments from the app.
  for (const item of items(fake)) {
    expect(() => item.run(undefined, undefined)).not.toThrow()
    expect(item.when(undefined as unknown as string, null)).toBe(false)
  }
  expect(() => numberRow(fake, 42 as unknown as string)).not.toThrow()
})

test("menu titles follow the language", async () => {
  const fake = opened()
  await fake.clock.flush()
  fake.speak("es")
  expect(items(fake).map((item) => item.title)).toEqual(["Marcar en rojo", "Marcar en naranja", "Marcar en verde", "Marcar en azul", "Marcar en morado", "Quitar marca"])
  expect(numberRow(fake, msgID(2))!.content).toBe("Mensaje #2")
})
