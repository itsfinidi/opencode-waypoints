import { expect, test } from "vitest"
import { markKey } from "../src/model/marks"
import { startWindow } from "../src/app/window"
import { problems } from "../src/guard"
import { assistant, childSession, compaction, msgID, rootSession, transcript, user } from "./fixtures/api"
import { fakeCtx, session } from "./fixtures/ctx"
import { byKey, type FakeNode } from "./fixtures/ui"

const SESSION = "ses_sampleA000000000000000"
const OTHER = "ses_sampleB000000000000000"
const HERE = markKey("local", SESSION)
const PROPS = { sessionId: SESSION, height: 823, width: 1400 }
const AT = 1797521844324
const CMP = msgID(50, "c")
const LINE = `cmp:${CMP}`

/** Four exchanges with a compaction after the second. Questions 1, 2 and 4 are marked and 2 has a name. */
const SAMPLE = [...transcript(2), compaction(CMP, AT + 1500), ...transcript(4).slice(6)]
type Command = { id: string; run: () => unknown }
type Fake = ReturnType<typeof fakeCtx>

async function shown(list: { id: string; type: string }[] = SAMPLE, colors: Record<string, string> = { [msgID(1)]: "red", [msgID(2)]: "green", [msgID(4)]: "blue" }, names: Record<string, string> = { [msgID(2)]: "Decision" }, data: unknown = rootSession(SESSION)) {
  const fake = fakeCtx({ store: new Map<string, unknown>([["marks", { version: 1, sessions: { [HERE]: colors } }], ["names", { version: 1, sessions: { [HERE]: names } }]]) })
  fake.server.put("local", SESSION, { data, messages: list, inbox: [] })
  fake.server.put("local", OTHER, { data: rootSession(OTHER), messages: transcript(3), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  return fake
}
const draw = (fake: Fake) => fake.render("strip", PROPS) as FakeNode
const command = async (fake: Fake, id = "remember") => {
  ;(fake.added.commands as Command[]).find((each) => each.id === id)!.run()
  await settle(fake)
}
const settle = async (fake: Fake) => {
  for (let i = 0; i < 12; i++) await fake.clock.flush()
}
const inserted = (fake: Fake) => fake.services.Composer.InsertText.mock.calls.map((call) => call[0] as string)
const toasts = (fake: Fake) => fake.services.Toast.Show.mock.calls.map((call) => (call[0] as { title: string }).title)
/** Right-clicks the compaction line and picks `row`; gives the rows it had. */
const lineMenu = async (fake: Fake, row: string | null = null) => {
  fake.services.Menu.OpenAsync.mockResolvedValueOnce(row)
  byKey(draw(fake), LINE)!.props.onContextMenu({ kind: "context", x: 5, y: 6 })
  await settle(fake)
  return (fake.services.Menu.OpenAsync.mock.calls.at(-1)![0] as { x: number; y: number; items: { id?: string; title?: string; enabled?: boolean }[] })
}

test("the line's menu puts what was marked before that compaction in the composer, and never sends", async () => {
  const fake = await shown()
  fake.services.Composer.Text.mockReturnValue("My draft")
  const menu = await lineMenu(fake, "remember")
  expect(menu).toMatchObject({ x: 5, y: 6 })
  expect(menu.items.at(-1)).toEqual({ id: "remember", title: "Remind the agent of what is marked (2)", enabled: true })
  expect(inserted(fake)).toEqual(["\nKeep in mind these earlier messages of mine:\n\n#1\nSample question\n\n#2 · Decision\nSample question"])
  expect(fake.services.Composer.Focus).toHaveBeenCalledOnce()
  expect(fake.services.Composer.SetText).not.toHaveBeenCalled()
  expect(fake.server.RequestAsync.mock.calls.every((call) => call[0] === "GET")).toBe(true)
  expect(toasts(fake)).toEqual([])
})

test("opening the menu reads no message, and leaving it does nothing", async () => {
  const fake = await shown()
  const before = fake.server.paths.length
  await lineMenu(fake)
  expect(fake.server.paths).toHaveLength(before)
  expect(inserted(fake)).toEqual([])
})

test("the command takes every marked message", async () => {
  const fake = await shown()
  await command(fake)
  expect(inserted(fake)[0]!.match(/^#\d+/gm)).toEqual(["#1", "#2", "#4"])
})

test("a line with nothing marked before it has no menu and no hint", async () => {
  const fake = await shown(SAMPLE, { [msgID(4)]: "red" }, {})
  const line = byKey(draw(fake), LINE)!
  expect(line.type).toBe("box")
  expect(line.props.onContextMenu).toBeUndefined()
  expect(line.props.label).not.toContain("Right-click")
  const marked = byKey(draw(await shown()), LINE)!
  expect(marked.props.label).toContain("Right-click")
})

test("nothing marked, a subagent's session or no composer: a notice and nothing inserted", async () => {
  const none = await shown(SAMPLE, {}, {})
  await command(none)
  expect(toasts(none)).toEqual(["There is no marked message to remind the agent of."])
  const closed = await shown()
  closed.services.Composer.Active.mockReturnValue(false)
  await command(closed)
  expect(toasts(closed)).toEqual(["Couldn't read the marked messages."])
  const child = await shown(SAMPLE, undefined, undefined, childSession(SESSION, OTHER))
  await command(child)
  for (const fake of [none, closed, child]) expect(inserted(fake)).toEqual([])
})

/** Holds back the messages read one by one until `release` is called. */
function hold(fake: Fake, fail?: string) {
  const answer = fake.server.RequestAsync.getMockImplementation()!
  let release!: () => void
  const gate = new Promise<void>((resolve) => (release = resolve))
  fake.server.RequestAsync.mockImplementation(async (method, path, body, options) => {
    if (/\/message\/msg_/.test(path)) await gate
    if (fail && path.endsWith(fail)) throw new Error("offline")
    return answer(method, path, body, options)
  })
  return () => release()
}

test("one message that cannot be read: nothing is inserted, and it says so", async () => {
  const fake = await shown()
  hold(fake, msgID(2))()
  await command(fake)
  expect(inserted(fake)).toEqual([])
  expect(toasts(fake)).toEqual(["Couldn't read the marked messages."])
})

test("going to another session while they are read inserts nothing there, and says nothing", async () => {
  const fake = await shown()
  const release = hold(fake)
  await command(fake)
  fake.route(session(OTHER))
  release()
  await settle(fake)
  expect(inserted(fake)).toEqual([])
  expect(toasts(fake)).toEqual([])
})

test("pressing twice puts them in once, and it works again afterwards", async () => {
  const fake = await shown()
  const release = hold(fake)
  await command(fake)
  await command(fake)
  release()
  await settle(fake)
  expect(inserted(fake)).toHaveLength(1)
  await command(fake)
  expect(inserted(fake)).toHaveLength(2)
})

test("a long message is cut and only the last 20 marked go in, and it says so", async () => {
  const long = [user(msgID(1), AT, "x".repeat(5000)), assistant(msgID(1, "a"), AT + 10), ...transcript(2).slice(3)]
  const cut = await shown(long, { [msgID(1)]: "red" }, {})
  await command(cut)
  expect(inserted(cut)[0]).toContain(`${"x".repeat(2000)}…`)
  expect(inserted(cut)[0]).not.toContain("x".repeat(2001))
  expect(toasts(cut)).toEqual(["Part of what you marked was left out."])
  const many = await shown(transcript(25), Object.fromEntries(Array.from({ length: 25 }, (_, n) => [msgID(n + 1), "red"])), {})
  await command(many)
  for (let i = 0; i < 5; i++) await settle(many)
  expect(inserted(many)[0]!.match(/^#\d+/gm)).toEqual(Array.from({ length: 20 }, (_, n) => `#${n + 6}`))
  expect(toasts(many)).toEqual(["Part of what you marked was left out."])
})

test("a marked message with only an attachment and no name is left out, and it says so", async () => {
  const list = [user(msgID(1), AT, "", { files: [{ name: "sample.png" }] }), ...transcript(2).slice(3)]
  const fake = await shown(list, { [msgID(1)]: "red", [msgID(2)]: "red" }, {})
  await command(fake)
  expect(inserted(fake)[0]!.match(/^#\d+/gm)).toEqual(["#2"])
  expect(toasts(fake)).toEqual(["Part of what you marked was left out."])
})

test("a reading that hangs does not stop the next one in another session, nor puts anything in later", async () => {
  const fake = await shown()
  const answer = fake.server.RequestAsync.getMockImplementation()!
  const release = hold(fake)
  await command(fake)
  fake.server.put("local", OTHER, { data: rootSession(OTHER), messages: SAMPLE, inbox: [] })
  fake.route(session(OTHER))
  await settle(fake)
  fake.server.RequestAsync.mockImplementation(answer)
  await command(fake)
  expect(toasts(fake)).toEqual(["There is no marked message to remind the agent of."])
  fake.route(session(SESSION))
  await settle(fake)
  await command(fake)
  expect(inserted(fake)).toHaveLength(1)
  release()
  await settle(fake)
  expect(inserted(fake)).toHaveLength(1)
})

test("a message with only an attachment goes in by its name", async () => {
  const list = [user(msgID(1), AT, "", { files: [{ name: "sample.png" }] }), ...transcript(2).slice(3)]
  const fake = await shown(list, { [msgID(1)]: "red" }, { [msgID(1)]: "The sketch" })
  await command(fake)
  expect(inserted(fake)[0]).toMatch(/#1 · The sketch$/)
})

test("find lists the messages newest first, with their names, and goes to the one picked", async () => {
  const fake = await shown()
  const select = fake.services.Dialog.SelectAsync
  select.mockResolvedValueOnce(msgID(2))
  await command(fake, "find")
  const spec = select.mock.calls[0]![0] as { placeholder: string; options: { value: string; label: string }[] }
  expect(spec.placeholder).toBe("Type a word or a number")
  expect(spec.options.map((option) => option.label)).toEqual(["#4 · Sample question", "#3 · Sample question", "#2 · Decision · Sample question", "#1 · Sample question"])
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenCalledWith(SESSION, msgID(2), { highlight: true })
})

test("find goes nowhere when cancelled, or when another session is shown by then", async () => {
  const fake = await shown()
  const select = fake.services.Dialog.SelectAsync
  select.mockResolvedValueOnce(null)
  await command(fake, "find")
  let pick!: (id: string) => void
  select.mockImplementationOnce(() => new Promise((resolve) => (pick = resolve)))
  await command(fake, "find")
  fake.route(session(OTHER))
  await fake.clock.flush()
  pick(msgID(2))
  await settle(fake)
  expect(fake.services.Timeline.ScrollToMessage).not.toHaveBeenCalled()
})

test("find with no list says so, and a dialog that fails is recorded", async () => {
  const child = await shown(SAMPLE, undefined, undefined, childSession(SESSION, OTHER))
  await command(child, "find")
  expect(toasts(child)).toEqual(["There are no messages to search right now."])
  const fake = await shown()
  fake.services.Dialog.SelectAsync.mockRejectedValueOnce(new Error("no dialog"))
  await command(fake, "find")
  expect(problems().has("command.find")).toBe(true)
})
