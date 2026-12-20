// Which question a reply answers, from the conversation the app has loaded for the routed session.
// Nothing of the replies is downloaded: a session's replies can weigh tens of megabytes, more than
// the app lets a plugin hold.
import type { MessageID } from "../model/types"
import { readTurns } from "../source/turns"
import { guard } from "./guard"
import type { SessionTracker } from "./session"

export interface Replies {
  /** The question `replyID` answers, when the app has both loaded; undefined otherwise. */
  questionOf(replyID: string): MessageID | undefined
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
  let visible = new Map<MessageID, string>()
  const history = new Map<MessageID, string>()
  const listeners: (() => void)[] = []
  const timeline = guard("replies.timeline", () => ctx.GetService("Timeline"), undefined)

  function notify() {
    for (const listener of listeners) guard("replies.listener", listener, undefined)
  }

  function read() {
    const sessionID = session.current()?.id
    const turns = sessionID && timeline ? guard("replies.turns", () => timeline.Turns(sessionID), undefined) : undefined
    const { questions, loaded, previews } = readTurns(turns)
    // Loaded questions supersede history even when their new answer is blank or unfinished.
    for (const id of loaded) history.delete(id)
    const next = new Map<MessageID, string>()
    for (const [id, entry] of previews) {
      next.set(id, entry.text)
      if (!entry.completed) continue
      history.set(id, entry.text)
      if (history.size > 100) history.delete(history.keys().next().value!)
    }
    for (const [id, text] of history) next.set(id, text)
    if (same(pairs, questions) && same(visible, next)) return
    pairs = questions
    visible = next
    notify()
  }

  guard("replies.changed", () => timeline?.Changed.Connect(() => guard("replies.changed", read, undefined)), undefined)
  session.onChange(() => {
    history.clear()
    read()
  })
  session.onRevert(() => {
    history.clear()
    visible.clear()
    notify()
  })
  read()
  return {
    questionOf: (replyID) => pairs.get(replyID),
    previewOf: (questionID) => visible.get(questionID),
    onChange: (listener) => void listeners.push(listener),
  }
}
