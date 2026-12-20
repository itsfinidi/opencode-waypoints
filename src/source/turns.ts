import type { MessageID } from "../model/types"
import { safeID, shape } from "./messages"

/**
 * Which question each reply answers, from the turns the app has loaded (`Timeline.Turns`).
 *
 * The app lists the loaded part of the conversation in order, a question and then its reply; a reply
 * of several steps is one turn, under the id of its first message. That id is the one the message
 * footer and `ActiveMessage` give. A reply gets the question of the last user turn before it. A reply
 * whose question is not loaded, or comes after a user turn that cannot be read, gets none: a number
 * is never guessed. Nothing of the replies is downloaded for this.
 */
export function questionsOfReplies(turns: unknown): ReadonlyMap<MessageID, MessageID> {
  const questions = new Map<MessageID, MessageID>()
  if (!Array.isArray(turns)) return questions
  let question: MessageID | undefined
  for (const item of turns) {
    const value = shape(item)
    if (value?.role === "user") question = safeID(value.messageId)
    else if (value?.role === "assistant") {
      const reply = safeID(value.messageId)
      if (reply !== undefined && question !== undefined) questions.set(reply, question)
    }
  }
  return questions
}
