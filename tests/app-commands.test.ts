import { expect, test } from "vitest"
import { startWindow } from "../src/app/window"
import { assistant, msgID, rootSession, transcript, user } from "./fixtures/api"
import { fakeCtx, session } from "./fixtures/ctx"
import { byKey, node } from "./fixtures/ui"

const SESSION = "ses_sampleA000000000000000"
const PROPS = { sessionId: SESSION, height: 823, width: 1400 }

type Command = { id: string; title: string; bind?: string; requiresSession?: boolean; run: (input?: string) => unknown }

async function shown(messages: { id: string; type: string }[] = transcript(30)) {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages, inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  fake.loadTranscript(SESSION, messages)
  return fake
}

const command = (fake: ReturnType<typeof fakeCtx>, id: string) => (fake.added.commands as Command[]).find((each) => each.id === id)!

test("six commands, no default keybinds", async () => {
  const fake = await shown()
  const commands = fake.added.commands as Command[]
  expect(commands.map((each) => [each.id, each.title, each.requiresSession === true])).toEqual([
    ["toggle", "Waypoints: show or hide the strip", false],
    ["back", "Waypoints: go back", true],
    ["focus", "Waypoints: go to the strip", true],
    ["find", "Waypoints: find a message…", true],
    ["remember", "Waypoints: remind the agent of what is marked", true],
    ["diagnose", "Waypoints: diagnostics", false],
  ])
  expect(commands.every((each) => each.bind === undefined)).toBe(true)
  fake.speak("es")
  expect((fake.added.commands as Command[]).map((each) => each.title)).toEqual(["Waypoints: mostrar u ocultar la tira", "Waypoints: volver", "Waypoints: ir a la tira", "Waypoints: buscar un mensaje…", "Waypoints: recordar lo marcado", "Waypoints: diagnóstico"])
})

test("toggle hides and shows the strip", async () => {
  const fake = await shown()
  command(fake, "toggle").run()
  expect(fake.render("strip", PROPS)).toBeNull()
  expect(fake.store.data.get("settings")).toEqual({ strip: false, numbers: true })
  command(fake, "toggle").run()
  expect(fake.render("strip", PROPS)).not.toBeNull()
})

test("back goes back after a jump", async () => {
  const fake = await shown()
  fake.read(msgID(20, "a"))
  byKey(node(fake.render("strip", PROPS)), `sq:${msgID(1)}`)!.props.onPress({ kind: "press" })
  command(fake, "back").run()
  expect(fake.services.Timeline.ScrollToMessage).toHaveBeenLastCalledWith(SESSION, msgID(20), { highlight: true })
})

test("focus puts the keyboard on the square being read, or the first one shown", async () => {
  const fake = await shown()
  // Nothing drawn yet: nothing to focus.
  command(fake, "focus").run()
  expect(fake.services.Layout.Focus).not.toHaveBeenCalled()
  fake.read(msgID(15, "a"))
  fake.render("strip", PROPS)
  command(fake, "focus").run()
  expect(fake.services.Layout.Focus).toHaveBeenLastCalledWith(`sq:${msgID(15)}`)
  fake.read(null)
  fake.render("strip", PROPS)
  command(fake, "focus").run()
  expect(fake.services.Layout.Focus).toHaveBeenLastCalledWith(`sq:${msgID(1)}`)
  // The strip turned off: nothing.
  fake.services.Layout.Focus.mockClear()
  command(fake, "toggle").run()
  fake.render("strip", PROPS)
  command(fake, "focus").run()
  expect(fake.services.Layout.Focus).not.toHaveBeenCalled()
})

test("commands never throw", async () => {
  const fake = await shown()
  fake.store.Value("settings", {}).Set = () => {
    throw new Error("Sample question")
  }
  fake.services.Layout.Focus.mockImplementation(() => {
    throw new Error("Sample question")
  })
  fake.services.Dialog.AlertAsync.mockRejectedValue(new Error("Sample question"))
  fake.render("strip", PROPS)
  for (const each of fake.added.commands as Command[]) expect(() => each.run()).not.toThrow()
  await fake.clock.flush()
})

test("diagnose output contains no message text", async () => {
  const fake = await shown([user(msgID(1), 1797521844324, "SECRET"), assistant(msgID(1, "a"), 1797521844334, "SECRET"), user(msgID(2), 1797521845324, "SECRET")])
  command(fake, "diagnose").run()
  await fake.clock.flush()
  const spec = fake.services.Dialog.AlertAsync.mock.calls[0]![0] as { title: string; body: string }
  expect(spec.title).toBe("Waypoints diagnostics")
  const lines = spec.body.split("\n")
  expect(lines).toHaveLength(5)
  expect(lines[0]).toMatch(/^Services: .*Timeline/)
  expect(lines[1]).toBe("Parts added: rail (edge), answer, menu.number, menu.marks, menu.reuse, settings, commands")
  expect(lines[2]).toBe(`Message list: ready · ${SESSION} · 2`)
  expect(lines[3]).toMatch(/^Problems: /)
  expect(lines[4]).toMatch(/^Version: .* · contract 1\.21$/)
  const text = `${spec.title}\n${spec.body}`
  expect(text).not.toContain("SECRET")
  expect(text).not.toContain("msg_")
})

test("diagnose names a part that failed, without its text", async () => {
  const fake = await shown()
  fake.services.Layout.Focus.mockImplementation(() => {
    throw new Error("SECRET")
  })
  fake.render("strip", PROPS)
  command(fake, "focus").run()
  command(fake, "diagnose").run()
  await fake.clock.flush()
  const body = (fake.services.Dialog.AlertAsync.mock.calls[0]![0] as { body: string }).body
  expect(body).toContain("command.focus: Error: failed")
  expect(body).not.toContain("SECRET")
})

test("diagnose names why the list failed, as a fixed word", async () => {
  const fake = await shown()
  fake.server.RequestAsync.mockImplementation(async (_method, path) => ({ text: "", ok: false, status: 0, error: `GET ${path}: SECRET: http status: 500` }))
  fake.services.Server.Connected.emit(true)
  await fake.clock.flush()
  command(fake, "diagnose").run()
  await fake.clock.flush()
  const body = (fake.services.Dialog.AlertAsync.mock.calls[0]![0] as { body: string }).body
  expect(body.split("\n")[2]).toBe(`Message list: failed · ${SESSION} · list`)
  expect(body).not.toContain("SECRET")
})
