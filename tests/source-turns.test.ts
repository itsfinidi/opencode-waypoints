import { expect, test } from "vitest"
import { questionOfStep, readTurns } from "../src/source/turns"
import { msgID } from "./fixtures/api"

/** A turn as `Timeline.Turns` gives it (OpenCode Desktop 2.6.6). */
const turn = (messageId: string, role: string) => ({ id: messageId, messageId, role, text: "Sample", timestamp: 1797521844324, steps: 1, completed: true })
const questionsOfReplies = (turns: unknown) => readTurns(turns).questions

test("only the first nonblank assistant text is used and the ellipsis fits inside 200 code points", () => {
  const { previews } = readTurns([
    turn("q", "user"), { ...turn("a", "assistant"), text: " \t" },
    { ...turn("b", "assistant"), text: "  Hi\n\n" + "😀".repeat(300) }, turn("c", "assistant"),
  ])
  expect(previews.get("q")?.text).toBe("Hi " + "😀".repeat(196) + "…")
})

test("a reply assigned to two questions in one snapshot gives neither a preview nor a number", () => {
  const { previews, questions } = readTurns([turn("one", "user"), turn("a", "assistant"), turn("two", "user"), turn("a", "assistant")])
  expect(previews.size).toBe(0)
  expect(questions.size).toBe(0)
})

test("questionsOfReplies maps each reply to the question before it", () => {
  const turns = [turn(msgID(1), "user"), turn(msgID(1, "a"), "assistant"), turn(msgID(2), "user"), turn(msgID(2, "a"), "assistant")]
  expect(questionsOfReplies(turns)).toEqual(
    new Map([
      [msgID(1, "a"), msgID(1)],
      [msgID(2, "a"), msgID(2)],
    ]),
  )
})

test("questionsOfReplies gives no question to a reply whose question is not loaded", () => {
  // The app loads the end of a long session first: it may start with a reply.
  const turns = [turn(msgID(7, "a"), "assistant"), turn(msgID(8), "user"), turn(msgID(8, "a"), "assistant")]
  expect(questionsOfReplies(turns)).toEqual(new Map([[msgID(8, "a"), msgID(8)]]))
})

test("questionsOfReplies never carries a question past one it cannot read", () => {
  const turns = [turn(msgID(1), "user"), turn(msgID(1, "a"), "assistant"), { role: "user", messageId: "not a safe id/" }, turn(msgID(2, "a"), "assistant")]
  expect(questionsOfReplies(turns)).toEqual(new Map([[msgID(1, "a"), msgID(1)]]))
})

test("questionsOfReplies skips what is not a turn and answers nothing for anything else", () => {
  const turns = [null, 7, turn(msgID(1), "user"), { role: "assistant" }, turn(msgID(1, "a"), "assistant"), turn(msgID(1, "x"), "system")]
  expect(questionsOfReplies(turns)).toEqual(new Map([[msgID(1, "a"), msgID(1)]]))
  expect(questionsOfReplies(undefined)).toEqual(new Map())
  expect(questionsOfReplies("turns")).toEqual(new Map())
})

const steps = (id: string, count = 2) => ({ ...turn(id, "assistant"), steps: count })
const step = (turns: unknown, id: string) => questionOfStep(readTurns(turns), id)

test("a later step of a reply gives the question of its turn, by the order of the ids", () => {
  const turns = [turn("m1", "user"), steps("m2"), turn("m5", "user"), steps("m6")]
  expect(step(turns, "m2")).toBe("m1")
  expect(step(turns, "m3")).toBe("m1")
  expect(step(turns, "m6")).toBe("m5")
  expect(step(turns, "m9")).toBe("m5")
})

test("a step gives no question when its turn is in doubt", () => {
  // Before everything loaded, and in a turn whose question is not loaded.
  expect(step([turn("m3", "user"), steps("m4")], "m2")).toBeUndefined()
  expect(step([steps("m1"), turn("m3", "user"), steps("m4")], "m2")).toBeUndefined()
  // The app says that reply has a single step.
  expect(step([turn("m1", "user"), steps("m2", 1)], "m3")).toBeUndefined()
  // It may be the first step of an answer the app has not listed yet.
  expect(step([turn("m1", "user"), steps("m2"), turn("m4", "user")], "m5")).toBeUndefined()
  expect(step([turn("m1", "user"), steps("m2"), turn("m4", "user")], "m3")).toBe("m1")
  // Ids out of order, a turn that cannot be read, nothing at all.
  expect(step([turn("m5", "user"), steps("m6"), turn("m1", "user"), steps("m2")], "m7")).toBeUndefined()
  expect(step([turn("m1", "user"), steps("m2"), { role: "assistant", messageId: 4 }], "m3")).toBeUndefined()
  expect(step(undefined, "m3")).toBeUndefined()
  // Two questions for one reply.
  expect(step([turn("m1", "user"), steps("m2"), turn("m3", "user"), steps("m2")], "m2")).toBeUndefined()
})
