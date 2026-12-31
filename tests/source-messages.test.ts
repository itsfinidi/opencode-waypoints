import { expect, test } from "vitest"
import { Cancelled, fetchAll, fetchUserText, isGone, maxPages, PAGE_LIMITS, SessionGone, toCompactionInput, toPendingInput, toUserInput, type Request } from "../src/source/messages"
import { assistant, compaction, gone, idle, inboxItem, messageServer, msgID, rootSession, system, transcript, unreachable, user } from "./fixtures/api"
import { fakeServer } from "./fixtures/ctx"

const SESSION = "ses_sample0000000000000000"
const running = () => false
const ids = (list: readonly unknown[]) => list.map((message) => (message as { id: string }).id)
const page = (data: readonly unknown[], next?: string) => ({ ok: true, status: 200, json: { data, cursor: next === undefined ? { previous: "p" } : { next, previous: "p" } } })

test("fetchAll walks every page oldest first", async () => {
  // 45 questions: 3 pages.
  const all = transcript(45)
  const server = messageServer(SESSION, () => all)
  const list = await fetchAll(server.request, SESSION, running, "user")
  expect(server.paths).toHaveLength(3)
  expect(server.paths[0]).toBe(`/api/session/${SESSION}/message?limit=${PAGE_LIMITS.user}&type=user`)
  expect(ids(list)).toEqual(ids(all.filter((message) => message.type === "user")))
})

test("fetchAll asks for one type of message on every page, and gets only that type", async () => {
  // 45 exchanges: 135 messages, 45 of them questions, in 3 pages of questions.
  const all = transcript(45)
  const server = messageServer(SESSION, () => all)
  const list = await fetchAll(server.request, SESSION, running, "user")
  expect(server.paths).toHaveLength(3)
  for (const path of server.paths) expect(path).toMatch(new RegExp(`^/api/session/${SESSION}/message\\?limit=${PAGE_LIMITS.user}&type=user(&cursor=[^&]+)?$`))
  expect(ids(list)).toEqual(ids(all.filter((message) => message.type === "user")))
  const compactions = await fetchAll(messageServer(SESSION, () => [...all, compaction(msgID(46, "c"), 1797999999999)]).request, SESSION, running, "compaction")
  expect(ids(compactions)).toEqual([msgID(46, "c")])
})

test("fetchAll keeps of each page only what the model reads", async () => {
  // A question can carry a pasted image inline: hundreds of kilobytes the strip never needs.
  const heavy = user(msgID(1), 5, "Sample question", { files: [{ type: "file", mime: "image/png", source: { type: "inline" }, data: "x".repeat(1_000_000) }] })
  const list = await fetchAll(async () => page([heavy]), SESSION, running, "user")
  expect(list).toEqual([{ id: msgID(1), created: 5, text: "Sample question", files: 1 }])
  expect(await fetchAll(async () => page([compaction(msgID(3, "c"), 3, "completed", "auto")]), SESSION, running, "compaction")).toEqual([{ id: msgID(3, "c"), created: 3, status: "completed", reason: "auto" }])
})

test("a question that cannot be read fails the list: the numbers after it would be wrong and its mark lost", async () => {
  const { time: _time, ...undated } = user(msgID(1), 1) as Record<string, unknown>
  for (const odd of [user("bad id!", 1), undated, { ...user(msgID(1), 1), type: "prompt" }, null, "text"]) {
    const list = fetchAll(async () => page([user(msgID(2), 2), odd as never]), SESSION, running, "user")
    await expect(list).rejects.toMatchObject({ name: "SourceFailure", kind: "shape" })
  }
})

test("a compaction that cannot be read is only left out: it changes no number", async () => {
  const odd = { ...compaction(msgID(3, "c"), 3), reason: "new-reason" }
  const list = await fetchAll(async () => page([odd as never, compaction(msgID(4, "c"), 4)]), SESSION, running, "compaction")
  expect(list.map((item) => item.id)).toEqual([msgID(4, "c")])
})

test("questions come in small pages, compactions in large ones", async () => {
  // 20 questions with an image each stay far below what the app lets a plugin hold.
  expect(PAGE_LIMITS).toEqual({ user: 20, compaction: 200 })
  const server = messageServer(SESSION, () => transcript(45))
  await fetchAll(server.request, SESSION, running, "user")
  expect(server.paths).toHaveLength(3)
  for (const path of server.paths) expect(path).toContain("?limit=20&type=user")
  await fetchAll(server.request, SESSION, running, "compaction")
  expect(server.paths.at(-1)).toBe(`/api/session/${SESSION}/message?limit=200&type=compaction`)
})

test("a session may have 20000 questions before it is too long", async () => {
  expect(maxPages("user")).toBe(1000)
  expect(maxPages("compaction")).toBe(100)
})

test("fetchAll rejects a repeated cursor", async () => {
  let call = 0
  const request: Request = async () => page([user(msgID(++call), call)], "same")
  await expect(fetchAll(request, SESSION, running, "user")).rejects.toThrow(/cursor/i)
})

test("fetchAll rejects a failed page", async () => {
  const all = transcript(450)
  const server = messageServer(SESSION, () => all)
  const request: Request = async (path) => (path.includes("cursor=") ? unreachable(path) : server.request(path))
  const failure = fetchAll(request, SESSION, running, "user")
  await expect(failure).rejects.toThrow(/lookup address/)
  await expect(failure).rejects.not.toBeInstanceOf(SessionGone)
})

test("fetchAll rejects a first page that fails without being a 404", async () => {
  const request: Request = async (path) => unreachable(path)
  await expect(fetchAll(request, SESSION, running, "user")).rejects.not.toBeInstanceOf(SessionGone)
  await expect(fetchAll(async () => ({ ok: false, status: 500, error: "boom" }), SESSION, running, "user")).rejects.not.toBeInstanceOf(SessionGone)
})

test("fetchAll rejects a page that is not a list", async () => {
  await expect(fetchAll(async () => ({ ok: true, status: 200, json: { data: "x" } }), SESSION, running, "user")).rejects.toThrow()
  await expect(fetchAll(async () => ({ ok: true, status: 200 }), SESSION, running, "user")).rejects.toThrow()
  await expect(fetchAll(async () => page([user(msgID(1), 1)], 7 as unknown as string), SESSION, running, "user")).rejects.toThrow(/cursor/i)
})

test("fetchAll rejects more pages than maxPages", async () => {
  let call = 0
  const request: Request = async () => (call++, page([user(msgID(call), call)], `c${call}`))
  await expect(fetchAll(request, SESSION, running, "user")).rejects.toThrow(/pages/)
  expect(call).toBe(maxPages("user"))
})

test("fetchAll stops when cancelled", async () => {
  const all = transcript(150)
  const server = messageServer(SESSION, () => all)
  let cancelled = false
  const request: Request = async (path) => {
    const answer = await server.request(path)
    cancelled = true
    return answer
  }
  await expect(fetchAll(request, SESSION, () => cancelled, "user")).rejects.toBeInstanceOf(Cancelled)
  expect(server.paths).toHaveLength(1)
  await expect(fetchAll(server.request, SESSION, () => true, "user")).rejects.toBeInstanceOf(Cancelled)
  expect(server.paths).toHaveLength(1)
})

test("fetchAll never decides that a session is gone: a 404 on the list is a plain failure", async () => {
  // Only the session's own details may say it is gone; a missing or renamed list route must not.
  const server = messageServer(SESSION, () => transcript(3))
  for (const request of [server.request, async () => ({ ok: false, status: 404 }), async (path: string) => ({ ok: false, status: 0, error: `GET ${path}: Not Found: http status: 404` })] as Request[]) {
    const failure = fetchAll(request, request === server.request ? "ses_other00000000000000000" : SESSION, running, "user")
    await expect(failure).rejects.toThrow()
    await expect(failure).rejects.not.toBeInstanceOf(SessionGone)
  }
})

test("fetchAll treats a 404 after the first page as a failure, not as a gone session", async () => {
  const all = transcript(450)
  const server = messageServer(SESSION, () => all)
  const request: Request = async (path) => (path.includes("cursor=") ? gone(path, SESSION) : server.request(path))
  const failure = fetchAll(request, SESSION, running, "user")
  await expect(failure).rejects.toThrow()
  await expect(failure).rejects.not.toBeInstanceOf(SessionGone)
})

test("fetchAll encodes the id and cursor", async () => {
  const paths: string[] = []
  const request: Request = async (path) => (paths.push(path), paths.length === 1 ? page([user(msgID(2), 2)], "a+b/c=") : page([user(msgID(1), 1)]))
  const list = await fetchAll(request, "ses odd/id", running, "user")
  expect(paths).toEqual([`/api/session/ses%20odd%2Fid/message?limit=${PAGE_LIMITS.user}&type=user`, `/api/session/ses%20odd%2Fid/message?limit=${PAGE_LIMITS.user}&type=user&cursor=a%2Bb%2Fc%3D`])
  expect(ids(list)).toEqual([msgID(1), msgID(2)])
})

test("fetchAll ends on an empty page without a cursor", async () => {
  let call = 0
  const pages = [page([user(msgID(2), 2), user(msgID(1), 1)], "a"), page([])]
  const list = await fetchAll(async () => pages[call++]!, SESSION, running, "user")
  expect(ids(list)).toEqual([msgID(1), msgID(2)])
  expect(call).toBe(2)
})

test("fetchAll rejects an empty page that carries a cursor: the list would be partial", async () => {
  let call = 0
  const pages = [page([user(msgID(3), 3), user(msgID(2), 2)], "a"), page([], "b"), page([user(msgID(1), 1)])]
  await expect(fetchAll(async () => pages[call++]!, SESSION, running, "user")).rejects.toThrow(/empty/i)
  expect(call).toBe(2)
})

test("fetchAll drops duplicate ids across pages", async () => {
  let call = 0
  const pages = [page([user(msgID(3), 3), user(msgID(2), 2)], "a"), page([user(msgID(2), 2), user(msgID(1), 1)])]
  const list = await fetchAll(async () => pages[call++]!, SESSION, running, "user")
  expect(ids(list)).toEqual([msgID(1), msgID(2), msgID(3)])
})

test("isGone knows only the server's own answer for a missing session", () => {
  const path = `/api/session/${SESSION}`
  expect(isGone(gone(path, SESSION), SESSION)).toBe(true)
  // OpenCode Desktop 2.6.1 never answers status 404; a bare one proves nothing.
  expect(isGone({ ok: false, status: 404 }, SESSION)).toBe(false)
  expect(isGone({ ok: false, status: 404, error: `GET ${path}: Session not found: ${SESSION}: http status: 404` }, SESSION)).toBe(false)
  // Another session's not-found, a 404 of a route, or anything else is not this session gone.
  expect(isGone(gone(path, "ses_other00000000000000000"), SESSION)).toBe(false)
  expect(isGone({ ok: false, status: 0, error: `GET ${path}: Not Found: http status: 404` }, SESSION)).toBe(false)
  expect(isGone(unreachable(path), SESSION)).toBe(false)
  expect(isGone({ ok: false, status: 0 }, SESSION)).toBe(false)
  expect(isGone({ ok: false, status: 0, error: `GET x: Session not found: ${SESSION}: http status: 404 later` }, SESSION)).toBe(false)
  expect(isGone({ ok: true, status: 200, json: {} }, SESSION)).toBe(false)
})

test("toUserInput reads a user message", () => {
  expect(toUserInput(user(msgID(1), 5, "Sample question"))).toEqual({ id: msgID(1), created: 5, text: "Sample question", files: 0 })
})

test("toUserInput skips a message without time.created", () => {
  expect(toUserInput({ id: msgID(1), text: "Sample", type: "user" })).toBeUndefined()
  expect(toUserInput({ id: msgID(1), text: "Sample", time: {}, type: "user" })).toBeUndefined()
  expect(toUserInput({ id: msgID(1), text: "Sample", time: { created: Number.NaN }, type: "user" })).toBeUndefined()
})

test("toUserInput counts attachments", () => {
  const message = user(msgID(1), 5, "Sample", { files: [{}, {}], metadata: { attachments: [{ path: "sample.ts" }] } })
  expect(toUserInput(message)?.files).toBe(3)
})

test("toUserInput keeps an attachment-only message with empty text", () => {
  expect(toUserInput(user(msgID(1), 5, "", { files: [{}] }))).toEqual({ id: msgID(1), created: 5, text: "", files: 1 })
  const { text: _, ...withoutText } = user(msgID(2), 6, "", { files: [{}] })
  expect(toUserInput(withoutText)).toEqual({ id: msgID(2), created: 6, text: "", files: 1 })
})

test("toUserInput takes the typed text from the metadata", () => {
  expect(toUserInput(user(msgID(1), 5, "Sample expanded", { metadata: { displayText: "/sample" } }))?.displayText).toBe("/sample")
})

test("toUserInput ignores other types and unsafe ids", () => {
  for (const other of [assistant(msgID(1), 1), idle(msgID(2), 2), system(msgID(3), 3), compaction(msgID(4), 4), null, "user"]) expect(toUserInput(other)).toBeUndefined()
  expect(toUserInput(user('x"]{}', 1))).toBeUndefined()
})

test("toCompactionInput reads a compaction and ignores anything else", () => {
  expect(toCompactionInput(compaction(msgID(1), 7, "running", "manual"))).toEqual({ id: msgID(1), created: 7, status: "running", reason: "manual" })
  expect(toCompactionInput(user(msgID(2), 1))).toBeUndefined()
  expect(toCompactionInput(compaction(msgID(3), 1, "odd", "auto"))).toBeUndefined()
})

/** The fake app's server with one session holding `messages`, as the `Request` the source gets. */
function serving(messages: { id: string; type: string }[]) {
  const server = fakeServer()
  server.put("local", SESSION, { data: rootSession(SESSION), messages, inbox: [] })
  const request: Request = (path) => server.RequestAsync("GET", path)
  return { request, paths: () => server.paths.map((each) => each.path) }
}

test("fetchUserText reads one of the user's messages from its own path", async () => {
  const server = serving([user(msgID(1), 5, "Sample question"), assistant(msgID(1, "a"), 6), user(msgID(2), 7, "Sample other question")])
  expect(await fetchUserText(server.request, SESSION, msgID(1))).toEqual({ text: "Sample question", files: 0 })
  expect(server.paths()).toEqual([`/api/session/${SESSION}/message/${msgID(1)}`])
})

test("fetchUserText encodes both ids in the path", async () => {
  const paths: string[] = []
  await fetchUserText(async (path) => (paths.push(path), unreachable(path)), "ses/a b", "msg?c")
  expect(paths).toEqual(["/api/session/ses%2Fa%20b/message/msg%3Fc"])
})

test("fetchUserText gives the typed command, not its expansion", async () => {
  const server = serving([user(msgID(1), 5, "Sample expanded prompt", { metadata: { displayText: "/review src" } })])
  expect(await fetchUserText(server.request, SESSION, msgID(1))).toEqual({ text: "/review src", files: 0 })
})

test("fetchUserText counts the message's attachments", async () => {
  const server = serving([user(msgID(1), 5, "Sample question", { files: [{}], metadata: { attachments: [{}] } })])
  expect(await fetchUserText(server.request, SESSION, msgID(1))).toEqual({ text: "Sample question", files: 2 })
})

test("fetchUserText gives nothing when the answer is not ok", async () => {
  // The message is gone (a rewind): the server's 404 comes as status 0.
  const server = serving([user(msgID(1), 5)])
  expect(await fetchUserText(server.request, SESSION, msgID(9))).toBeUndefined()
  expect(await fetchUserText(async (path) => unreachable(path), SESSION, msgID(1))).toBeUndefined()
  expect(await fetchUserText(async (path) => gone(path, SESSION), SESSION, msgID(1))).toBeUndefined()
  expect(await fetchUserText(serving([]).request, "ses_sample_unknown", msgID(1))).toBeUndefined()
  expect(await fetchUserText(async () => ({ ok: false, status: 500, json: { data: user(msgID(1), 5) } }), SESSION, msgID(1))).toBeUndefined()
})

test("fetchUserText gives nothing for a message that is not the user's", async () => {
  const server = serving([user(msgID(1), 5), assistant(msgID(1, "a"), 6), compaction(msgID(2, "c"), 7)])
  expect(await fetchUserText(server.request, SESSION, msgID(1, "a"))).toBeUndefined()
  expect(await fetchUserText(server.request, SESSION, msgID(2, "c"))).toBeUndefined()
  // Nor for an answer that is not a message.
  for (const json of [undefined, null, {}, { data: null }, { data: "Sample" }, { data: [user(msgID(1), 5)] }])
    expect(await fetchUserText(async () => ({ ok: true, status: 200, json }), SESSION, msgID(1))).toBeUndefined()
})

test("fetchUserText gives nothing when the server answers with another message", async () => {
  const answer = async () => ({ ok: true, status: 200, json: { data: user(msgID(2), 5, "Sample other question") } })
  expect(await fetchUserText(answer, SESSION, msgID(1))).toBeUndefined()
})

test("fetchUserText lets a failing request reject to its caller", async () => {
  await expect(
    fetchUserText(
      async () => {
        throw new Error("Sample failure")
      },
      SESSION,
      msgID(1),
    ),
  ).rejects.toThrow("Sample failure")
})

test("toPendingInput reads a queued inbox prompt", () => {
  expect(toPendingInput(inboxItem(msgID(1), SESSION, "Sample queued"))).toEqual({ id: msgID(1), delivery: "queue", text: "Sample queued" })
  expect(toPendingInput({ ...inboxItem(msgID(2), SESSION), type: "compaction" })).toBeUndefined()
})
