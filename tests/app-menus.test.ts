import { expect, test } from "vitest"
import { problems } from "../src/guard"
import { startWindow } from "../src/app/window"
import { markKey } from "../src/model/marks"
import { assistant, childSession, inboxItem, msgID, rootSession, transcript, user } from "./fixtures/api"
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
  run: (id?: string, context?: unknown) => unknown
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
const REUSE = ["Use again", true] as const

test("menu shows number and colours on a user message", async () => {
  const fake = opened()
  await fake.clock.flush()
  expect(fake.slots.find((slot) => slot.id === "number")!.at).toBe("session.message.menu")
  expect(numberRow(fake, msgID(2))!.content).toBe("Message #2")
  expect(items(fake).every((item) => item.menu === "session.message")).toBe(true)
  expect(rows(fake, msgID(2))).toEqual([...COLOURS.map((title) => [title, true]), REUSE])
  row(fake, "Mark green").run(msgID(2), context(msgID(2)))
  expect(book(fake)[HERE]).toEqual({ [msgID(2)]: "green" })
  // The colour it has is shown disabled, and it can be removed.
  expect(rows(fake, msgID(2))).toEqual([...COLOURS.map((title) => [title, title !== "Mark green"]), ["Remove mark", true], REUSE])
  row(fake, "Remove mark").run(msgID(2), context(msgID(2)))
  expect(book(fake)[HERE]).toBeUndefined()
})

test("a reply's menu marks the question it answers, and shows no number", async () => {
  const fake = opened()
  await fake.clock.flush()
  fake.loadTranscript(SESSION, transcript(3))
  const reply = msgID(2, "a")
  expect(numberRow(fake, reply, "assistant")).toBeNull()
  // "Use again" is for the user's own messages.
  expect(rows(fake, reply, "assistant")).toEqual(COLOURS.map((title) => [title, true]))
  row(fake, "Mark green").run(reply, context(reply, "assistant"))
  expect(book(fake)[HERE]).toEqual({ [msgID(2)]: "green" })
  // The question and its reply share one mark.
  const both = [...COLOURS.map((title) => [title, title !== "Mark green"]), ["Remove mark", true]]
  expect(rows(fake, reply, "assistant")).toEqual(both)
  expect(rows(fake, msgID(2))).toEqual([...both, REUSE])
  row(fake, "Remove mark").run(reply, context(reply, "assistant"))
  expect(book(fake)[HERE]).toBeUndefined()
})

test("a reply whose question is not known for sure offers nothing", async () => {
  const fake = opened()
  await fake.clock.flush()
  const reply = msgID(2, "a")
  // Nothing loaded, then only the reply without its question.
  expect(rows(fake, reply, "assistant")).toEqual([])
  fake.loadTranscript(SESSION, transcript(3).filter((message) => message.id !== msgID(2) && message.id !== msgID(1)))
  expect(rows(fake, reply, "assistant")).toEqual([])
  row(fake, "Mark red").run(reply, context(reply, "assistant"))
  expect(book(fake)).toEqual({})
  // Nor on another session's message.
  fake.loadTranscript(SESSION, transcript(3))
  expect(rows(fake, reply, "assistant", OTHER)).toEqual([])
  expect(rows(fake, msgID(2), "user", OTHER)).toEqual([])
  expect(numberRow(fake, msgID(2), "user", OTHER)).toBeNull()
})

test("every step of a reply marks the question it answers", async () => {
  const fake = opened()
  await fake.clock.flush()
  fake.loadTranscript(SESSION, transcript(3).flatMap((message) => (message.id === msgID(2, "a") ? [message, { id: msgID(2, "b"), type: "assistant" }] : [message])))
  const step = msgID(2, "b")
  expect(rows(fake, step, "assistant")).toEqual(COLOURS.map((title) => [title, true]))
  row(fake, "Mark blue").run(step, context(step, "assistant"))
  expect(book(fake)[HERE]).toEqual({ [msgID(2)]: "blue" })
})

test("a reply never marks a prompt that is still queued", async () => {
  const fake = fakeCtx()
  const queued = msgID(9, "q")
  const reply = msgID(9, "a")
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(3), inbox: [inboxItem(queued, SESSION)] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  fake.loadTranscript(SESSION, [{ id: queued, type: "user" }, { id: reply, type: "assistant" }])
  expect(rows(fake, reply, "assistant")).toEqual([])
  expect(rows(fake, queued)).toHaveLength(5)
})

test("menu shows no number and no colour before the list is complete", async () => {
  const fake = opened()
  expect(numberRow(fake, msgID(2))).toBeNull()
  // A mark the complete list would not keep would be pruned without a word: none is offered yet.
  expect(rows(fake, msgID(2))).toEqual([])
  await fake.clock.flush()
  expect(numberRow(fake, msgID(2))!.content).toBe("Message #2")
  expect(rows(fake, msgID(2))).toEqual([...COLOURS.map((title) => [title, true]), REUSE])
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
  expect(items(fake).map((item) => item.title)).toEqual([
    "Marcar en rojo",
    "Marcar en naranja",
    "Marcar en verde",
    "Marcar en azul",
    "Marcar en morado",
    "Quitar marca",
    "Volver a usar",
    "Volver a usar (sin adjuntos)",
  ])
  expect(numberRow(fake, msgID(2))!.content).toBe("Mensaje #2")
})

test("menu offers to use a question again", async () => {
  const fake = opened()
  await fake.clock.flush()
  expect(items(fake).filter((item) => item.id.startsWith("reuse")).map((item) => [item.id, item.menu])).toEqual([
    ["reuse", "session.message"],
    ["reuse.files", "session.message"],
  ])
  fake.services.Composer.Text.mockReturnValue("Sample draft")
  await row(fake, "Use again").run(msgID(2), context(msgID(2)))
  expect(fake.services.Composer.InsertText.mock.calls).toEqual([["\nSample question"]])
  expect(fake.services.Composer.Focus).toHaveBeenCalledTimes(1)
  expect(fake.services.Composer.SetText).not.toHaveBeenCalled()
})

test("menu uses a question again only in the session its menu was opened on", async () => {
  const fake = opened()
  await fake.clock.flush()
  const before = fake.server.paths.length
  // The row was offered for this session; the app hands back another one, or none, when picked.
  await row(fake, "Use again").run(msgID(2), context(msgID(2), "user", OTHER))
  await row(fake, "Use again").run(msgID(2), { messageId: msgID(2), role: "user" })
  await row(fake, "Use again").run(msgID(2), context(msgID(2), "user", "bad id!"))
  expect(fake.server.paths).toHaveLength(before)
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect(fake.services.Toast.Show).not.toHaveBeenCalled()
})

test("menu offers no reuse on a reply, another session, without a composer or before the list", async () => {
  const fake = opened()
  expect(rows(fake, msgID(2)).map(([title]) => title)).not.toContain("Use again")
  await fake.clock.flush()
  expect(rows(fake, msgID(2, "a"), "assistant")).toEqual([])
  expect(rows(fake, msgID(2), "user", OTHER)).toEqual([])
  // A reply's id with a user's role, as an odd app might send: not a question of the list.
  expect(rows(fake, msgID(2, "a")).map(([title]) => title)).not.toContain("Use again")
  fake.services.Composer.Active.mockReturnValue(false)
  expect(rows(fake, msgID(2)).map(([title]) => title)).not.toContain("Use again")
})

test("menu offers reuse without attachments on a question that had some, and none on an attachment alone", async () => {
  const fake = fakeCtx()
  const at = 1797521844324
  const list = [
    user(msgID(1), at, "Sample question with a file", { files: [{ name: "sample.png" }] }),
    assistant(msgID(1, "a"), at + 10),
    user(msgID(2), at + 1000, "", { files: [{ name: "sample.png" }] }),
    assistant(msgID(2, "a"), at + 1010),
  ]
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: list, inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(rows(fake, msgID(1))).toEqual([...COLOURS.map((title) => [title, true]), ["Use again (without attachments)", true]])
  expect(rows(fake, msgID(2))).toEqual(COLOURS.map((title) => [title, true]))
  await row(fake, "Use again (without attachments)").run(msgID(1), context(msgID(1)))
  expect(fake.services.Composer.InsertText.mock.calls).toEqual([["Sample question with a file"]])
})

test("menu says when a question could not be read again", async () => {
  const fake = opened()
  await fake.clock.flush()
  fake.server.RequestAsync.mockRejectedValue(new Error("Sample question"))
  await row(fake, "Use again").run(msgID(2), context(msgID(2)))
  expect(fake.services.Toast.Show.mock.calls).toEqual([[{ title: "Couldn't read that message." }]])
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect([...problems().keys()].filter((part) => part.includes("reuse"))).toEqual([])
})

test("a broken composer leaves only reuse out, and diagnose names it", async () => {
  const fake = fakeCtx({ broken: ["Composer"] })
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(3), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  expect(rows(fake, msgID(2))).toEqual(COLOURS.map((title) => [title, true]))
  expect(numberRow(fake, msgID(2))!.content).toBe("Message #2")
  const diagnose = (fake.added.commands as { id: string; run: () => void }[]).find((each) => each.id === "diagnose")!
  diagnose.run()
  await fake.clock.flush()
  const body = (fake.services.Dialog.AlertAsync.mock.calls[0]![0] as { body: string }).body
  expect(body).toMatch(/^Services: .*Composer/)
  expect(body).toContain("menu.reuse: Error: failed")
  expect(body).not.toMatch(/Parts added: .*menu\.reuse/)
})
