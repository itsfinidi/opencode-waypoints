import { expect, test } from "vitest"
import { fetchAll, mergeOrder, PAGE_LIMIT, toCompactionInput, toUserInput, type ListInput } from "../src/source/messages"
import { assistant, compaction, pagedLister, user } from "./fixtures/server"

const transcript = (count: number) => Array.from({ length: count }, (_, index) => [user(`msg_u${String(index + 1).padStart(4, "0")}`, index * 10), assistant(`msg_a${index}`, index * 10 + 1)]).flat()
const never = new AbortController().signal

test("walks every page and returns oldest first", async () => {
  const lister = pagedLister(() => transcript(430))
  const all = (await fetchAll(lister, "ses_1", "user", never)) as { id: string }[]
  expect(all).toHaveLength(430)
  expect(all[0]!.id).toBe("msg_u0001")
  expect(all.at(-1)!.id).toBe("msg_u0430")
  expect(lister.calls.map((call) => call.input.limit)).toEqual([PAGE_LIMIT, PAGE_LIMIT, PAGE_LIMIT, PAGE_LIMIT])
})

test("stops on an empty page even if a cursor came with it", async () => {
  const pages = [{ data: [user("msg_2", 2), user("msg_1", 1)], cursor: { next: "a" } }, { data: [], cursor: { next: "b" } }]
  let call = 0
  const all = await fetchAll({ list: async () => pages[call++]! }, "ses_1", "user", never)
  expect(all.map((message: any) => message.id)).toEqual(["msg_1", "msg_2"])
  expect(call).toBe(2)
})

test("stops when a page has no next cursor", async () => {
  let call = 0
  const all = await fetchAll({ list: async () => (call++, { data: [user("msg_1", 1)], cursor: {} }) }, "ses_1", "user", never)
  expect(all).toHaveLength(1)
  expect(call).toBe(1)
})

test("rejects instead of returning a partial list when a cursor repeats", async () => {
  const lister = { list: async () => ({ data: [user(`msg_${Math.random()}`.replace(".", ""), 1)], cursor: { next: "same" } }) }
  await expect(fetchAll(lister, "ses_1", "user", never)).rejects.toThrow(/cursor/i)
})

test("rejects when aborted", async () => {
  const controller = new AbortController()
  const lister = pagedLister(() => transcript(430))
  const original = lister.list.bind(lister)
  lister.list = async (input, options) => {
    const page = await original(input, options)
    controller.abort()
    return page
  }
  await expect(fetchAll(lister, "ses_1", "user", controller.signal)).rejects.toThrow()
})

test("drops duplicate ids across pages", async () => {
  const pages = [
    { data: [user("msg_3", 3), user("msg_2", 2)], cursor: { next: "a" } },
    { data: [user("msg_2", 2), user("msg_1", 1)], cursor: {} },
  ]
  let call = 0
  const all = await fetchAll({ list: async () => pages[call++]! }, "ses_1", "user", never)
  expect(all.map((message: any) => message.id)).toEqual(["msg_1", "msg_2", "msg_3"])
})

test("never sends order, and sends the cursor with the type and limit", async () => {
  const lister = pagedLister(() => transcript(250))
  await fetchAll(lister, "ses_1", "user", never)
  const inputs: ListInput[] = lister.calls.map((call) => call.input)
  expect(inputs.every((input) => !("order" in input))).toBe(true)
  expect(inputs[1]).toEqual({ sessionID: "ses_1", type: "user", limit: PAGE_LIMIT, cursor: "200" })
})

test("passes the abort signal to every request", async () => {
  const controller = new AbortController()
  const lister = pagedLister(() => transcript(250))
  await fetchAll(lister, "ses_1", "user", controller.signal)
  expect(lister.calls.every((call) => call.signal === controller.signal)).toBe(true)
})

test("toUserInput reads a user message", () => {
  expect(toUserInput(user("msg_1", 5, "hello", { files: [{}, {}] }))).toEqual({ id: "msg_1", created: 5, text: "hello", files: 2 })
})

test("toUserInput takes the typed text and path attachments from the metadata", () => {
  const message = user("msg_1", 5, "expanded", { metadata: { displayText: "/review", attachments: [{ path: "a.ts" }] } })
  expect(toUserInput(message)).toEqual({ id: "msg_1", created: 5, text: "expanded", displayText: "/review", files: 1 })
})

test("toUserInput ignores other types and unsafe ids", () => {
  expect(toUserInput({ type: "synthetic", id: "msg_1", time: { created: 1 }, text: "x" })).toBeUndefined()
  expect(toUserInput({ type: "user", id: 'x"]{}', time: { created: 1 }, text: "x" })).toBeUndefined()
  expect(toUserInput(null)).toBeUndefined()
  expect(toUserInput({ type: "user", id: "msg_1", text: "no time" })).toBeUndefined()
})

test("toCompactionInput reads a compaction and ignores anything else", () => {
  expect(toCompactionInput(compaction("msg_c", 7, "running", "manual"))).toEqual({ id: "msg_c", created: 7, status: "running", reason: "manual" })
  expect(toCompactionInput(user("msg_1", 1))).toBeUndefined()
  expect(toCompactionInput({ type: "compaction", id: "msg_c", time: { created: 1 }, status: "odd", reason: "auto" })).toBeUndefined()
})

test("mergeOrder keeps fetched ids first and lets the live order win for the rest", () => {
  const [a, b, c, d] = ["a", "b", "c", "d"].map((id) => ({ id }))
  expect(mergeOrder([a!, b!, c!], [c!, b!, d!]).map((item) => item.id)).toEqual(["a", "c", "b", "d"])
})

test("mergeOrder takes the live copy of a message that is in both", () => {
  const fetched = [{ id: "a", created: 1 }]
  const live = [{ id: "a", created: 99 }]
  expect(mergeOrder(fetched, live)).toEqual([{ id: "a", created: 99 }])
})

test("replyStart gives the first text of the reply to a message", async () => {
  const { replyStart } = await import("../src/source/messages")
  const live = [
    user("msg_1", 1),
    { id: "msg_a1", type: "assistant", time: { created: 2 }, content: [{ type: "reasoning", text: "thinking" }, { type: "text", text: "  Sure,\n here it is " }] },
    user("msg_2", 3),
    assistant("msg_a2", 4),
  ]
  expect(replyStart(live, "msg_1")).toBe("Sure, here it is")
  expect(replyStart(live, "msg_2")).toBe("ok")
})

test("replyStart is undefined when the reply is not loaded or has no text yet", async () => {
  const { replyStart } = await import("../src/source/messages")
  expect(replyStart([user("msg_1", 1), user("msg_2", 2), assistant("msg_a", 3)], "msg_1")).toBeUndefined()
  expect(replyStart([user("msg_1", 1)], "msg_gone")).toBeUndefined()
  expect(replyStart([user("msg_1", 1), { id: "msg_a", type: "assistant", time: { created: 2 }, content: [] }], "msg_1")).toBeUndefined()
})
