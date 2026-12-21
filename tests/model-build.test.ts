import { expect, test } from "vitest"
import { buildModel, preview, PREVIEW_MAX, waypointFor } from "../src/model/build"
import type { Item, ModelInput, UserInput } from "../src/model/types"

const u = (id: string, created: number, text = id): UserInput => ({ id, created, text, files: 0 })
const input = (over: Partial<ModelInput>): ModelInput => ({ users: [], compactions: [], pending: [], child: false, ...over })
const numbered = (items: readonly Item[]) => items.flatMap((item) => (item.kind === "waypoint" ? [[item.id, item.number]] : []))
/** Whether `text` has half of a surrogate pair without the other half. */
const loneSurrogate = (text: string) => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(text)
/** `text` without the "…" a cut preview ends with. */
const uncut = (text: string) => {
  expect(text.endsWith("…")).toBe(true)
  return text.slice(0, -1)
}

test("numbers follow the given order, not the ids", () => {
  const model = buildModel(input({ users: [u("msg_b", 1), u("msg_a", 2)] }))
  expect(numbered(model.items)).toEqual([["msg_b", 1], ["msg_a", 2]])
  expect(model.count).toBe(2)
  expect(model.numbers.get("msg_a")).toBe(2)
})

test("a child session has no waypoints", () => {
  const model = buildModel(input({ child: true, users: [u("msg_1", 1)] }))
  expect(model.items).toEqual([])
  expect(model.count).toBe(0)
  expect(model.waypoints.size).toBe(0)
})

test("waypoints holds each numbered waypoint by id, the same item the list has", () => {
  const model = buildModel(
    input({
      users: [u("msg_1", 10), u("msg_2", 20, "second"), u("msg_3", 30), u("msg_4", 40)],
      pending: [{ id: "msg_3", delivery: "queue", text: "later" }],
      revertMessageID: "msg_4",
    }),
  )
  expect(model.waypoints.get("msg_2")).toMatchObject({ kind: "waypoint", number: 2, created: 20, preview: "second", files: 0 })
  expect(model.waypoints.get("msg_2")).toBe(model.items[1])
  // A pending prompt and a message hidden by a staged revert are not waypoints.
  expect(model.waypoints.has("msg_3")).toBe(false)
  expect(model.waypoints.has("msg_4")).toBe(false)
  expect([...model.waypoints.keys()]).toEqual([...model.numbers.keys()])
})

test("pending prompts are last and unnumbered", () => {
  const model = buildModel(input({ users: [u("msg_1", 1), u("msg_2", 2, "wait for me")], pending: [{ id: "msg_2", delivery: "steer", text: "wait for me" }] }))
  expect(model.count).toBe(1)
  expect(model.numbers.has("msg_2")).toBe(false)
  expect(model.items.at(-1)).toEqual({ kind: "pending", id: "msg_2", delivery: "steer", preview: "wait for me" })
})

test("a queued prompt that is not in the transcript yet is still shown as pending", () => {
  const model = buildModel(input({ users: [u("msg_1", 1)], pending: [{ id: "msg_9", delivery: "queue", text: "later" }] }))
  expect(model.items.map((item) => item.kind)).toEqual(["waypoint", "pending"])
})

test("a delivered prompt takes the next number", () => {
  const model = buildModel(input({ users: [u("msg_1", 1), u("msg_3", 3), u("msg_2", 4)] }))
  expect(numbered(model.items)).toEqual([["msg_1", 1], ["msg_3", 2], ["msg_2", 3]])
})

test("a staged revert hides the messages from its boundary on", () => {
  const model = buildModel(input({ users: [u("msg_1", 1), u("msg_2", 2), u("msg_3", 3)], revertMessageID: "msg_2" }))
  expect([...model.numbers.keys()]).toEqual(["msg_1"])
  expect(model.items).toHaveLength(1)
})

test("clearing the revert brings the same numbers back", () => {
  const users = [u("msg_1", 1), u("msg_2", 2), u("msg_3", 3)]
  const before = buildModel(input({ users }))
  buildModel(input({ users, revertMessageID: "msg_2" }))
  const after = buildModel(input({ users }))
  expect(numbered(after.items)).toEqual(numbered(before.items))
  expect(after.count).toBe(3)
})

test("a compaction sits between the prompts around it and does not renumber", () => {
  const model = buildModel(
    input({ users: [u("msg_1", 10), u("msg_2", 30)], compactions: [{ id: "msg_c", created: 20, status: "completed", reason: "auto" }] }),
  )
  expect(model.items.map((item) => item.kind)).toEqual(["waypoint", "compaction", "waypoint"])
  expect(model.numbers.get("msg_2")).toBe(2)
  expect(model.items[1]).toEqual({ kind: "compaction", id: "msg_c", created: 20, status: "completed", reason: "auto" })
})

test("a failed compaction is not drawn", () => {
  const model = buildModel(
    input({ users: [u("msg_1", 10), u("msg_2", 30)], compactions: [{ id: "msg_c", created: 20, status: "failed", reason: "manual" }] }),
  )
  expect(model.items.map((item) => item.kind)).toEqual(["waypoint", "waypoint"])
})

test("a running compaction after the last prompt is the last item before pending ones", () => {
  const model = buildModel(
    input({
      users: [u("msg_1", 10), u("msg_2", 50)],
      compactions: [{ id: "msg_c", created: 20, status: "running", reason: "auto" }],
      pending: [{ id: "msg_2", delivery: "queue", text: "next" }],
    }),
  )
  expect(model.items.map((item) => item.kind)).toEqual(["waypoint", "compaction", "pending"])
  expect(model.items[1]).toMatchObject({ status: "running" })
})

test("a compaction at or after a staged revert is hidden with the messages", () => {
  const model = buildModel(
    input({
      users: [u("msg_1", 10), u("msg_3", 30)],
      compactions: [{ id: "msg_2", created: 20, status: "completed", reason: "manual" }],
      revertMessageID: "msg_2",
    }),
  )
  expect(model.items.map((item) => item.kind)).toEqual(["waypoint"])
})

test("an attachment-only prompt counts and has an empty preview", () => {
  const model = buildModel(input({ users: [{ id: "msg_1", created: 1, text: "", files: 2 }] }))
  expect(model.items[0]).toEqual({ kind: "waypoint", id: "msg_1", number: 1, created: 1, preview: "", files: 2 })
})

test("displayText wins over text in the preview", () => {
  const model = buildModel(input({ users: [{ id: "msg_1", created: 1, text: "expanded command template", displayText: "/review", files: 0 }] }))
  expect(model.items[0]).toMatchObject({ preview: "/review" })
})

test("the reply limit keeps regional indicators in pairs, including consecutive flags", () => {
  expect(preview("x".repeat(198) + "🇪🇸more", 199)).toBe("x".repeat(198) + "…")
  expect(preview("x".repeat(197) + "🇪🇸🇯🇵more", 199)).toBe("x".repeat(197) + "🇪🇸…")
  expect(preview("x".repeat(196) + "🇪🇸🇯🇵more", 199)).toBe("x".repeat(196) + "🇪🇸…")
})

test("shorter previews keep a joined emoji intact at the cut", () => {
  expect(preview("abc👩‍👧def", 4)).toBe("abc…")
  expect(preview("abc👩‍👧", 6)).toBe("abc👩‍👧")
})

test("preview collapses whitespace and cuts at 280 without splitting a joined emoji", () => {
  // 4 code points, then 5 per family: 280 falls inside the 56th family, so the cut steps back before it.
  const family = "👩‍👩‍👧"
  expect(preview("a\n\n b " + family.repeat(400))).toBe("a b " + family.repeat(55) + "…")
})

test("preview never splits an emoji", () => {
  const thumbs = "👍🏽"
  const cut = uncut(preview(thumbs.repeat(200)))
  expect(loneSurrogate(cut)).toBe(false)
  expect(cut.endsWith("👍")).toBe(false)
  expect(cut.endsWith(thumbs)).toBe(true)
  // One code point earlier, 280 falls between a thumb and its skin tone.
  expect(preview("x" + thumbs.repeat(200))).toBe("x" + thumbs.repeat(139) + "…")
})

test("preview never splits a surrogate pair", () => {
  const cut = uncut(preview("x".repeat(279) + "😀".repeat(5)))
  expect(cut).toBe("x".repeat(279) + "😀")
  expect(loneSurrogate(cut)).toBe(false)
})

test("preview keeps a combining accent with its letter", () => {
  const accented = "e\u0301"
  expect(uncut(preview(accented.repeat(300))).length % 2).toBe(0)
  expect(preview("x" + accented.repeat(300))).toBe("x" + accented.repeat(139) + "…")
})

test.each(["\u0300", "\u036F", "\u1AB0", "\u1AFF", "\u20D0", "\u20FF", "\uFE20", "\uFE2F"])("preview never cuts before the combining mark %j", (mark) => {
  expect(preview("x" + `a${mark}`.repeat(200))).toBe("x" + `a${mark}`.repeat(139) + "…")
})

test("preview never cuts before or after a zero-width joiner", () => {
  // 280 falls between the woman and the joiner, then between the joiner and the girl.
  expect(preview("x".repeat(279) + "👩‍👧" + "tail")).toBe("x".repeat(279) + "…")
  expect(preview("x".repeat(278) + "👩‍👧" + "tail")).toBe("x".repeat(278) + "…")
})

test.each(["\uFE0E", "\uFE0F"])("preview never cuts before the variation selector %j", (selector) => {
  expect(preview("x".repeat(279) + `❤${selector}` + "tail")).toBe("x".repeat(279) + "…")
})

test.each(["\u{1F3FB}", "\u{1F3FF}"])("preview never cuts before the skin tone %j", (tone) => {
  expect(preview("x".repeat(279) + `👋${tone}` + "tail")).toBe("x".repeat(279) + "…")
})

test("preview with no place to step back to cuts at 280 code points", () => {
  expect(preview("\u0301".repeat(300))).toBe("\u0301".repeat(PREVIEW_MAX) + "…")
  expect(preview("\u200D".repeat(300))).toBe("\u200D".repeat(PREVIEW_MAX) + "…")
})

test("a 5000-character single line is cut to the limit", () => {
  const cut = preview("x".repeat(5000))
  expect(cut).toBe("x".repeat(PREVIEW_MAX) + "…")
})

test("preview of 280 or fewer characters is the text", () => {
  expect(preview("y".repeat(PREVIEW_MAX))).toBe("y".repeat(PREVIEW_MAX))
  expect(preview("y".repeat(PREVIEW_MAX - 1))).toBe("y".repeat(PREVIEW_MAX - 1))
  // Longer than 280 in UTF-16 units, not in code points.
  expect(preview("😀".repeat(PREVIEW_MAX))).toBe("😀".repeat(PREVIEW_MAX))
})

test("right-to-left text is kept as written", () => {
  expect(preview("  مرحبا   بالعالم ")).toBe("مرحبا بالعالم")
})

test("preview of whitespace only is empty", () => {
  expect(preview(" \n\t ")).toBe("")
})

test("hostile text stays literal", () => {
  expect(preview('<img onerror=x>"};')).toBe('<img onerror=x>"};')
})

test("waypointFor returns a prompt's own id", () => {
  const model = buildModel(input({ users: [u("msg_1", 1), u("msg_2", 2)] }))
  expect(waypointFor(model, ["msg_1", "msg_2"], "msg_2")).toBe("msg_2")
})

test("waypointFor maps a shell or assistant turn to the previous prompt", () => {
  const model = buildModel(input({ users: [u("msg_1", 1), u("msg_2", 3)] }))
  expect(waypointFor(model, ["msg_1", "msg_sh", "msg_2"], "msg_sh")).toBe("msg_1")
})

test("waypointFor is undefined before the first prompt", () => {
  const model = buildModel(input({ users: [u("msg_2", 2)] }))
  expect(waypointFor(model, ["msg_sh", "msg_2"], "msg_sh")).toBeUndefined()
})

test("waypointFor is undefined for a turn that is not loaded", () => {
  const model = buildModel(input({ users: [u("msg_1", 1)] }))
  expect(waypointFor(model, ["msg_1"], "msg_unknown")).toBeUndefined()
})
