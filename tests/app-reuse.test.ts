import { expect, test, vi } from "vitest"
import { problems } from "../src/guard"
import { createComposer } from "../src/app/composer"
import { createReuse } from "../src/app/reuse"
import { serverRequest, sessionFacts, trackSession } from "../src/app/session"
import { safeDelay } from "../src/app/window"
import { messages } from "../src/i18n"
import { createFeed } from "../src/source/feed"
import { assistant, msgID, rootSession, transcript, user } from "./fixtures/api"
import { fakeCtx, session } from "./fixtures/ctx"

const SESSION = "ses_sampleA000000000000000"
const OTHER = "ses_sampleB000000000000000"
const AT = 1797521844324

/** A session whose second question has an attachment, whose third is only an attachment, and whose fourth was a command. */
const SAMPLE = [
  ...transcript(1),
  user(msgID(2), AT + 2000, "Sample question with a file", { files: [{ name: "sample.png" }] }),
  assistant(msgID(2, "a"), AT + 2010),
  user(msgID(3), AT + 3000, "", { files: [{ name: "sample.png" }] }),
  assistant(msgID(3, "a"), AT + 3010),
  user(msgID(4), AT + 4000, "Sample expanded command prompt", { metadata: { displayText: "/sample-command" } }),
  assistant(msgID(4, "a"), AT + 4010),
]

/** `createReuse` wired the way `startWindow` wires it, on a routed session whose list is complete. */
async function opened(list: { id: string; type: string }[] = SAMPLE) {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: list, inbox: [] })
  fake.route(session(SESSION))
  const server = fake.ctx.GetService("Server")
  const feed = createFeed({
    request: (path, route) => serverRequest(server, route)(path),
    facts: (sessionID, route) => sessionFacts(serverRequest(server, route))(sessionID),
    delay: safeDelay(fake.host.task),
    now: () => AT,
  })
  const tracker = trackSession(fake.ctx, feed)
  const toast = vi.fn()
  const reuse = createReuse({ feed, session: tracker, composer: createComposer(fake.ctx), request: (route) => serverRequest(server, route), toast, t: (key) => messages.en[key as keyof typeof messages.en] })
  tracker.start()
  await fake.clock.flush()
  return { fake, reuse, toast }
}

/** Holds back the server's answer for one message until `release` is called. */
function holdMessage(fake: ReturnType<typeof fakeCtx>) {
  const answer = fake.server.RequestAsync.getMockImplementation()!
  let release!: () => void
  const gate = new Promise<void>((resolve) => (release = resolve))
  fake.server.RequestAsync.mockImplementation(async (method, path, body, options) => {
    if (/\/message\/msg_/.test(path)) await gate
    return answer(method, path, body, options)
  })
  return () => release()
}

const reuseProblems = () => [...problems().keys()].filter((part) => part.startsWith("reuse"))

test("reuse is ready on a question with text, without files on one with an attachment", async () => {
  const { reuse } = await opened()
  expect(reuse.state(SESSION, msgID(1))).toBe("ready")
  expect(reuse.state(SESSION, msgID(2))).toBe("ready-without-files")
  expect(reuse.state(SESSION, msgID(4))).toBe("ready")
})

test("reuse is unavailable without text, a known question, the session or a composer", async () => {
  const { fake, reuse } = await opened()
  // Only an attachment: there is nothing to type again.
  expect(reuse.state(SESSION, msgID(3))).toBe("unavailable")
  // A reply, a message the list does not have, another session.
  expect(reuse.state(SESSION, msgID(1, "a"))).toBe("unavailable")
  expect(reuse.state(SESSION, msgID(99))).toBe("unavailable")
  expect(reuse.state(OTHER, msgID(1))).toBe("unavailable")
  // No composer on this screen, as in a subagent's session.
  fake.services.Composer.Active.mockReturnValue(false)
  expect(reuse.state(SESSION, msgID(1))).toBe("unavailable")
})

test("reuse is unavailable before the list is complete", async () => {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: SAMPLE, inbox: [] })
  fake.route(session(SESSION))
  const server = fake.ctx.GetService("Server")
  const feed = createFeed({
    request: (path, route) => serverRequest(server, route)(path),
    facts: (sessionID, route) => sessionFacts(serverRequest(server, route))(sessionID),
    delay: safeDelay(fake.host.task),
    now: () => AT,
  })
  const tracker = trackSession(fake.ctx, feed)
  const reuse = createReuse({ feed, session: tracker, composer: createComposer(fake.ctx), request: (route) => serverRequest(server, route), toast: vi.fn(), t: (key) => key })
  tracker.start()
  expect(reuse.state(SESSION, msgID(1))).toBe("unavailable")
  await fake.clock.flush()
  expect(reuse.state(SESSION, msgID(1))).toBe("ready")
})

test("reuse inserts the message's text at the caret and focuses the composer, never replacing the draft", async () => {
  const { fake, reuse, toast } = await opened()
  fake.services.Composer.Text.mockReturnValue("Sample draft")
  await reuse.run(SESSION, msgID(1))
  const composer = fake.services.Composer
  // On its own line after a draft that does not end in a space or a line break.
  expect(composer.InsertText.mock.calls).toEqual([["\nSample question"]])
  expect(composer.Focus).toHaveBeenCalledTimes(1)
  expect(composer.InsertText.mock.invocationCallOrder[0]!).toBeLessThan(composer.Focus.mock.invocationCallOrder[0]!)
  expect(composer.SetText).not.toHaveBeenCalled()
  expect(toast).not.toHaveBeenCalled()
  // Asked for at the moment, from the session's own server.
  expect(fake.server.paths.at(-1)).toEqual({ server: "local", path: `/api/session/${SESSION}/message/${msgID(1)}` })
})

test("reuse starts a new line only after a draft that does not already end in white space", async () => {
  const cases: [draft: unknown, inserted: string][] = [
    ["", "Sample question"],
    ["Sample draft", "\nSample question"],
    ["Sample draft\n", "Sample question"],
    ["Sample draft ", "Sample question"],
    ["Sample draft\t", "Sample question"],
    // A composer that gives no text is taken as empty.
    [undefined, "Sample question"],
  ]
  for (const [draft, inserted] of cases) {
    const { fake, reuse } = await opened()
    fake.services.Composer.Text.mockReturnValue(draft)
    await reuse.run(SESSION, msgID(1))
    expect(fake.services.Composer.InsertText.mock.calls).toEqual([[inserted]])
    expect(fake.services.Composer.SetText).not.toHaveBeenCalled()
  }
})

test("reuse still inserts the text when the composer cannot tell its draft", async () => {
  const { fake, reuse, toast } = await opened()
  fake.services.Composer.Text.mockImplementation(() => {
    throw new Error("no text")
  })
  await reuse.run(SESSION, msgID(1))
  expect(fake.services.Composer.InsertText.mock.calls).toEqual([["Sample question"]])
  expect(fake.services.Composer.Focus).toHaveBeenCalledTimes(1)
  expect(toast).not.toHaveBeenCalled()
})

test("reuse inserts what the user typed for a command, not its expansion", async () => {
  const { fake, reuse } = await opened()
  await reuse.run(SESSION, msgID(4))
  expect(fake.services.Composer.InsertText.mock.calls).toEqual([["/sample-command"]])
})

test("reuse inserts nothing when the user went to another session meanwhile", async () => {
  const { fake, reuse, toast } = await opened()
  const release = holdMessage(fake)
  const done = reuse.run(SESSION, msgID(1))
  await fake.clock.flush()
  fake.route(session(OTHER))
  release()
  await done
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect(fake.services.Composer.Focus).not.toHaveBeenCalled()
  expect(toast).not.toHaveBeenCalled()
  // The request went to the session it was asked for.
  expect(fake.server.paths.some((each) => each.path === `/api/session/${SESSION}/message/${msgID(1)}`)).toBe(true)
})

test("reuse does nothing for a session that is not the routed one", async () => {
  const { fake, reuse, toast } = await opened()
  // Another session's id while this one is routed: nothing is asked of any server.
  const before = fake.server.paths.length
  await expect(reuse.run(OTHER, msgID(1))).resolves.toBeUndefined()
  expect(fake.server.paths).toHaveLength(before)
  // The menu was opened on this session, and the user went to another one before picking.
  fake.route(session(OTHER))
  await fake.clock.flush()
  const switched = fake.server.paths.length
  await expect(reuse.run(SESSION, msgID(1))).resolves.toBeUndefined()
  expect(fake.server.paths).toHaveLength(switched)
  expect(fake.server.paths.some((each) => /\/message\/msg_/.test(each.path))).toBe(false)
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect(fake.services.Composer.Focus).not.toHaveBeenCalled()
  expect(toast).not.toHaveBeenCalled()
  expect(reuseProblems()).toEqual([])
})

test("reuse inserts nothing when the composer went away meanwhile", async () => {
  const { fake, reuse } = await opened()
  const release = holdMessage(fake)
  const done = reuse.run(SESSION, msgID(1))
  await fake.clock.flush()
  fake.services.Composer.Active.mockReturnValue(false)
  release()
  await done
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect(fake.services.Composer.Focus).not.toHaveBeenCalled()
})

test("reuse says it could not read a message the server no longer has", async () => {
  const { fake, reuse, toast } = await opened()
  // Rewound away after the menu opened.
  await reuse.run(SESSION, msgID(99))
  expect(toast.mock.calls).toEqual([["Couldn't read that message."]])
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect(reuseProblems()).toEqual([])
})

test("reuse says it could not read a message when the server fails", async () => {
  const { fake, reuse, toast } = await opened()
  fake.server.RequestAsync.mockRejectedValue(new Error("Sample question"))
  await expect(reuse.run(SESSION, msgID(1))).resolves.toBeUndefined()
  expect(toast.mock.calls).toEqual([["Couldn't read that message."]])
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect(reuseProblems()).toEqual([])
})

test("reuse says nothing about a failed read when the user went to another session meanwhile", async () => {
  const { fake, reuse, toast } = await opened()
  const release = holdMessage(fake)
  // Rewound away after the menu opened, and the user moved on while the server answered.
  const done = reuse.run(SESSION, msgID(99))
  await fake.clock.flush()
  fake.route(session(OTHER))
  release()
  await done
  expect(toast).not.toHaveBeenCalled()
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
  expect(reuseProblems()).toEqual([])
})

test("reuse treats a message with only whitespace as unreadable", async () => {
  const { fake, reuse, toast } = await opened()
  // The list still shows text; the message read now has none.
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: [user(msgID(1), AT, "  \n ")], inbox: [] })
  await reuse.run(SESSION, msgID(1))
  expect(toast.mock.calls).toEqual([["Couldn't read that message."]])
  expect(fake.services.Composer.InsertText).not.toHaveBeenCalled()
})

test("reuse never throws or rejects, and keeps no message text in its problems", async () => {
  const { fake, reuse } = await opened()
  fake.services.Composer.InsertText.mockImplementation(() => {
    throw new Error("Sample question")
  })
  await expect(reuse.run(SESSION, msgID(1))).resolves.toBeUndefined()
  expect(problems().get("reuse.run")).toBe("Error: failed")
  expect(() => reuse.state(undefined as unknown as string, 42 as unknown as string)).not.toThrow()
  await expect(reuse.run(SESSION, undefined as unknown as string)).resolves.toBeUndefined()
  fake.services.Composer.Active.mockImplementation(() => {
    throw new Error("Sample question")
  })
  expect(reuse.state(SESSION, msgID(1))).toBe("unavailable")
  expect([...problems().values()].join(" ")).not.toContain("Sample question")
})

test("reuse is unavailable, without throwing, when the composer service is", async () => {
  const fake = fakeCtx({ broken: ["Composer"] })
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: SAMPLE, inbox: [] })
  fake.route(session(SESSION))
  const server = fake.ctx.GetService("Server")
  const feed = createFeed({ request: (path, route) => serverRequest(server, route)(path), facts: (sessionID, route) => sessionFacts(serverRequest(server, route))(sessionID), delay: safeDelay(fake.host.task), now: () => AT })
  const tracker = trackSession(fake.ctx, feed)
  const toast = vi.fn()
  const reuse = createReuse({ feed, session: tracker, composer: createComposer(fake.ctx), request: (route) => serverRequest(server, route), toast, t: (key) => key })
  tracker.start()
  await fake.clock.flush()
  expect(reuse.state(SESSION, msgID(1))).toBe("unavailable")
  await expect(reuse.run(SESSION, msgID(1))).resolves.toBeUndefined()
})
