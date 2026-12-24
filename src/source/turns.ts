import { preview } from "../model/build"
import type { MessageID } from "../model/types"
import { safeID, shape } from "./messages"

/** The replies the app has loaded, to tell which one a later step belongs to. */
export interface ReplyOrder {
  /** In the conversation's order, each under the id of its first step. */
  replies: { id: MessageID; question: MessageID | undefined; several: boolean }[]
  /** Whether every id could be read and each is greater than the one before. */
  sorted: boolean
  /** The question at the end that has no reply listed yet; "" when its id cannot be read. */
  waiting: MessageID | undefined
}

/**
 * The question answered by the message `id` of a reply, whichever its step. The app's message menu
 * gives each step's own id, but `Timeline.Turns` lists only the first. The server hands out ids in
 * ascending order, so a step belongs to the last reply that starts at or before it. None when that
 * is in doubt: ids out of order, a reply of one step, or a question still waiting for its reply.
 */
export function questionOfStep({ questions, conflicts, order }: Pick<ReturnType<typeof readTurns>, "questions" | "conflicts" | "order">, id: MessageID): MessageID | undefined {
  if (questions.has(id) || conflicts.has(id)) return questions.get(id)
  if (!order.sorted || (order.waiting !== undefined && order.waiting <= id)) return undefined
  const reply = order.replies.findLast((each) => each.id <= id)
  return reply?.several ? reply.question : undefined
}

/**
 * Which question each reply answers, from the turns the app has loaded (`Timeline.Turns`).
 *
 * The app lists the loaded part of the conversation in order, a question and then its reply; a reply
 * of several steps is one turn, under the id of its first message. That id is the one the message
 * footer and `ActiveMessage` give. A reply gets the question of the last user turn before it. A reply
 * whose question is not loaded, or comes after a user turn that cannot be read, gets none: a number
 * is never guessed. Nothing of the replies is downloaded for this.
 */
export function readTurns(turns: unknown) {
  const questions = new Map<MessageID, MessageID>()
  const loaded = new Set<MessageID>()
  const conflicts = new Set<MessageID>()
  const previews = new Map<MessageID, { reply: MessageID; text: string; completed: boolean }>()
  const order: ReplyOrder = { replies: [], sorted: true, waiting: undefined }
  const result = { questions, loaded, previews, conflicts, order }
  if (!Array.isArray(turns)) return result
  let question: MessageID | undefined
  for (const item of turns) {
    const value = shape(item)
    if (value?.role === "user") {
      question = safeID(value.messageId)
      if (question !== undefined) loaded.add(question)
      order.waiting = question ?? ""
    } else if (value?.role === "assistant") {
      const reply = safeID(value.messageId)
      const last = order.replies.at(-1)
      if (reply === undefined || (last !== undefined && last.id >= reply)) order.sorted = false
      else order.replies.push({ id: reply, question, several: typeof value.steps === "number" && value.steps > 1 })
      order.waiting = undefined
      if (reply === undefined || question === undefined || conflicts.has(reply)) continue
      const previous = questions.get(reply)
      if (previous !== undefined && previous !== question) {
        conflicts.add(reply)
        questions.delete(reply)
        if (previews.get(previous)?.reply === reply) previews.delete(previous)
        continue
      }
      questions.set(reply, question)
      if (previews.has(question) || typeof value.text !== "string") continue
      // Leave room for the ellipsis within the 200-character budget.
      const text = preview(value.text, 199)
      if (text) previews.set(question, { reply, text, completed: value.completed === true })
    }
  }
  return result
}
