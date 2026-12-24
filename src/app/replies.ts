// Which question a reply answers, from the conversation the app has loaded for the routed session.
// Nothing of the replies is downloaded: a session's replies can weigh tens of megabytes, more than
// the app lets a plugin hold.
import type { MessageID } from "../model/types"
import { questionOfStep, readTurns } from "../source/turns"
import { guard } from "../guard"
import type { SessionTracker } from "./session"

export interface Replies {
  /** The question `replyID` answers, when the app has both loaded; undefined otherwise. */
  questionOf(replyID: string): MessageID | undefined
  /** The same for any step of a reply, as the message menu names it; undefined when in doubt. */
  questionOfStep(messageID: MessageID): MessageID | undefined
  previewOf(questionID: MessageID): string | undefined
  /** Calls `listener` after the known pairs or their previews changed. */
  onChange(listener: () => void): void
}

const same = (left: ReadonlyMap<MessageID, string>, right: ReadonlyMap<MessageID, string>) =>
  left.size === right.size && [...left].every(([reply, question]) => right.get(reply) === question)

/**
 * Reads `Timeline.Turns` of the routed session now, when another session is routed and on
 * `Timeline.Changed`; never while the conversation scrolls. A failing Timeline leaves no pairs.
 */
export function trackReplies(ctx: WindowContext, session: SessionTracker): Replies {
  let pairs = new Map<MessageID, MessageID>()
  // What `questionOfStep` needs of the last reading: ids only, no text.
  let steps: Parameters<typeof questionOfStep>[0] = readTurns(undefined)
  let visible = new Map<MessageID, string>()
  const history = new Map<MessageID, { reply: MessageID; text: string }>()
  // Turns takes only a session id. If two servers use that id, wait for the app to
  // unload the previous transcript. Keep only ownership, never text, across routes.
  const owners = new Map<string, string | null>()
  // Changed can still report the pre-revert transcript. An empty loading frame or a
  // page of older messages says nothing about whether the end has changed.
  let lastReply: MessageID | undefined
  let beforeRevert: MessageID | undefined
  const listeners: (() => void)[] = []
  const timeline = guard("replies.timeline", () => ctx.GetService("Timeline"), undefined)

  function notify() {
    for (const listener of listeners) guard("replies.listener", listener, undefined)
  }

  function read() {
    const route = session.current()
    let turns = route && timeline ? guard("replies.turns", () => timeline.Turns(route.id), undefined) : undefined
    if (route) {
      const owner = owners.get(route.id)
      if (owner !== undefined && owner !== route.server && !(Array.isArray(turns) && turns.length === 0)) {
        owners.set(route.id, null)
        turns = undefined
      } else owners.set(route.id, route.server)
    }
    const { questions, loaded, previews, conflicts, order } = readTurns(turns)
    steps = { questions, conflicts, order }
    for (const id of questions.keys()) lastReply = id
    if (beforeRevert !== undefined && lastReply === beforeRevert) previews.clear()
    else beforeRevert = undefined
    // Loaded questions supersede history even when their new answer is blank or unfinished.
    for (const [id, { reply }] of history) {
      if (loaded.has(id) || questions.has(reply) || conflicts.has(reply)) history.delete(id)
    }
    const next = new Map<MessageID, string>()
    for (const [id, entry] of previews) {
      next.set(id, entry.text)
      if (!entry.completed) continue
      history.set(id, entry)
      if (history.size > 100) history.delete(history.keys().next().value!)
    }
    for (const [id, entry] of history) next.set(id, entry.text)
    if (same(pairs, questions) && same(visible, next)) return
    pairs = questions
    visible = next
    notify()
  }

  guard("replies.changed", () => timeline?.Changed.Connect(() => guard("replies.changed", read, undefined)), undefined)
  session.onChange(() => {
    lastReply = beforeRevert = undefined
    history.clear()
    read()
  })
  session.onRevert(() => {
    beforeRevert = lastReply
    history.clear()
    visible.clear()
    notify()
  })
  read()
  return {
    questionOf: (replyID) => pairs.get(replyID),
    questionOfStep: (messageID) => questionOfStep(steps, messageID),
    previewOf: (questionID) => visible.get(questionID),
    onChange: (listener) => void listeners.push(listener),
  }
}
