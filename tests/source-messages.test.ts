import { expect, test } from "vitest"
import { answerNumbers, Cancelled, fetchAll, isGone, MAX_PAGES, PAGE_LIMIT, SessionGone, toCompactionInput, toPendingInput, toUserInput, type Request } from "../src/source/messages"
import { assistant, compaction, gone, idle, inboxItem, messageServer, msgID, system, transcript, unreachable, user } from "./fixtures/api"

const SESSION = "ses_sample0000000000000000"
const running = () => false
const ids = (list: readonly unknown[]) => list.map((message) => (message as { id: string }).id)
const page = (data: readonly unknown[], next?: string) => ({ ok: true, status: 200, json: { data, cursor: next === undefined ? { previous: "p" } : { next, previous: "p" } } })

test("fetchAll walks every page oldest first", async () => {
  const all = transcript(150)
  const server = messageServer(SESSION, () => all)
  const list = await fetchAll(server.request, SESSION, running)
  expect(server.paths).toHaveLength(3)
  expect(server.paths[0]).toBe(`/api/session/${SESSION}/message?limit=${PAGE_LIMIT}`)
  expect(ids(list)).toEqual(ids(all))
})

test("fetchAll rejects a repeated cursor", async () => {
  let call = 0
  const request: Request = async () => page([user(msgID(++call), call)], "same")
  await expect(fetchAll(request, SESSION, running)).rejects.toThrow(/cursor/i)
})

test("fetchAll rejects a failed page", async () => {
  const all = transcript(150)
  const server = messageServer(SESSION, () => all)
  const request: Request = async (path) => (path.includes("cursor=") ? unreachable(path) : server.request(path))
  const failure = fetchAll(request, SESSION, running)
  await expect(failure).rejects.toThrow(/lookup address/)
  await expect(failure).rejects.not.toBeInstanceOf(SessionGone)
})

test("fetchAll rejects a first page that fails without being a 404", async () => {
  const request: Request = async (path) => unreachable(path)
  await expect(fetchAll(request, SESSION, running)).rejects.not.toBeInstanceOf(SessionGone)
  await expect(fetchAll(async () => ({ ok: false, status: 500, error: "boom" }), SESSION, running)).rejects.not.toBeInstanceOf(SessionGone)
})

test("fetchAll rejects a page that is not a list", async () => {
  await expect(fetchAll(async () => ({ ok: true, status: 200, json: { data: "x" } }), SESSION, running)).rejects.toThrow()
  await expect(fetchAll(async () => ({ ok: true, status: 200 }), SESSION, running)).rejects.toThrow()
  await expect(fetchAll(async () => page([user(msgID(1), 1)], 7 as unknown as string), SESSION, running)).rejects.toThrow(/cursor/i)
})

test("fetchAll rejects more than MAX_PAGES pages", async () => {
  let call = 0
  const request: Request = async () => (call++, page([user(msgID(call), call)], `c${call}`))
  await expect(fetchAll(request, SESSION, running)).rejects.toThrow(/pages/)
  expect(call).toBe(MAX_PAGES)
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
  await expect(fetchAll(request, SESSION, () => cancelled)).rejects.toBeInstanceOf(Cancelled)
  expect(server.paths).toHaveLength(1)
  await expect(fetchAll(server.request, SESSION, () => true)).rejects.toBeInstanceOf(Cancelled)
  expect(server.paths).toHaveLength(1)
})

test("fetchAll never decides that a session is gone: a 404 on the list is a plain failure", async () => {
  // Only the session's own details may say it is gone; a missing or renamed list route must not.
  const server = messageServer(SESSION, () => transcript(3))
  for (const request of [server.request, async () => ({ ok: false, status: 404 }), async (path: string) => ({ ok: false, status: 0, error: `GET ${path}: Not Found: http status: 404` })] as Request[]) {
    const failure = fetchAll(request, request === server.request ? "ses_other00000000000000000" : SESSION, running)
    await expect(failure).rejects.toThrow()
    await expect(failure).rejects.not.toBeInstanceOf(SessionGone)
  }
})

test("fetchAll treats a 404 after the first page as a failure, not as a gone session", async () => {
  const all = transcript(150)
  const server = messageServer(SESSION, () => all)
  const request: Request = async (path) => (path.includes("cursor=") ? gone(path, SESSION) : server.request(path))
  const failure = fetchAll(request, SESSION, running)
  await expect(failure).rejects.toThrow()
  await expect(failure).rejects.not.toBeInstanceOf(SessionGone)
})

test("fetchAll encodes the id and cursor", async () => {
  const paths: string[] = []
  const request: Request = async (path) => (paths.push(path), paths.length === 1 ? page([user(msgID(2), 2)], "a+b/c=") : page([user(msgID(1), 1)]))
  const list = await fetchAll(request, "ses odd/id", running)
  expect(paths).toEqual([`/api/session/ses%20odd%2Fid/message?limit=${PAGE_LIMIT}`, `/api/session/ses%20odd%2Fid/message?limit=${PAGE_LIMIT}&cursor=a%2Bb%2Fc%3D`])
  expect(ids(list)).toEqual([msgID(1), msgID(2)])
})

test("fetchAll ends on an empty page without a cursor", async () => {
  let call = 0
  const pages = [page([user(msgID(2), 2), user(msgID(1), 1)], "a"), page([])]
  const list = await fetchAll(async () => pages[call++]!, SESSION, running)
  expect(ids(list)).toEqual([msgID(1), msgID(2)])
  expect(call).toBe(2)
})

test("fetchAll rejects an empty page that carries a cursor: the list would be partial", async () => {
  let call = 0
  const pages = [page([user(msgID(3), 3), user(msgID(2), 2)], "a"), page([], "b"), page([user(msgID(1), 1)])]
  await expect(fetchAll(async () => pages[call++]!, SESSION, running)).rejects.toThrow(/empty/i)
  expect(call).toBe(2)
})

test("fetchAll drops duplicate ids across pages", async () => {
  let call = 0
  const pages = [page([user(msgID(3), 3), user(msgID(2), 2)], "a"), page([user(msgID(2), 2), user(msgID(1), 1)])]
  const list = await fetchAll(async () => pages[call++]!, SESSION, running)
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

test("toPendingInput reads a queued inbox prompt", () => {
  expect(toPendingInput(inboxItem(msgID(1), SESSION, "Sample queued"))).toEqual({ id: msgID(1), delivery: "queue", text: "Sample queued" })
  expect(toPendingInput({ ...inboxItem(msgID(2), SESSION), type: "compaction" })).toBeUndefined()
})

test("answerNumbers maps each reply to the question before it", () => {
  const list = [assistant("a0", 0), user("u1", 1), assistant("a1", 2), idle("i1", 3), assistant("a2", 4), compaction("c1", 5), user("u2", 6), assistant("a3", 7)]
  const numbers = new Map([["u1", 1], ["u2", 2]])
  expect(answerNumbers(list, numbers)).toEqual(new Map([["a1", 1], ["a2", 1], ["a3", 2]]))
})

test("answerNumbers never carries a number past a question without one", () => {
  const list = [user("u1", 1), assistant("a1", 2), user("u2", 3), assistant("a2", 4)]
  expect(answerNumbers(list, new Map([["u1", 1]]))).toEqual(new Map([["a1", 1]]))
  const unsafe = [user("u1", 1), assistant("a1", 2), user('x"]{}', 3), assistant("a2", 4)]
  expect(answerNumbers(unsafe, new Map([["u1", 1]]))).toEqual(new Map([["a1", 1]]))
  expect(answerNumbers([null, 7, assistant("a1", 1)], new Map())).toEqual(new Map())
})
