// Which question a reply answers, from the conversation the app has loaded for the routed session.
// Nothing of the replies is downloaded: a session's replies can weigh tens of megabytes, more than
// the app lets a plugin hold.
import type { MessageID } from "../model/types"
import { questionsOfReplies } from "../source/turns"
import { guard } from "./guard"
import type { SessionTracker } from "./session"

export interface Replies {
  /** The question `replyID` answers, when the app has both loaded; undefined otherwise. */
  questionOf(replyID: string): MessageID | undefined
  /** Calls `listener` after the known pairs changed. */
  onChange(listener: () => void): void
}

const same = (left: ReadonlyMap<MessageID, MessageID>, right: ReadonlyMap<MessageID, MessageID>) =>
  left.size === right.size && [...left].every(([reply, question]) => right.get(reply) === question)

/**
 * Reads `Timeline.Turns` of the routed session now, when another session is routed and on
 * `Timeline.Changed`; never while the conversation scrolls. A failing Timeline leaves no pairs.
 */
export function trackReplies(ctx: WindowContext, session: SessionTracker): Replies {
  let pairs: ReadonlyMap<MessageID, MessageID> = new Map()
  const listeners: (() => void)[] = []
  const timeline = guard("replies.timeline", () => ctx.GetService("Timeline"), undefined)

  function read() {
    const sessionID = session.current()?.id
    const next = sessionID === undefined || timeline === undefined ? new Map() : guard("replies.turns", () => questionsOfReplies(timeline.Turns(sessionID)), new Map())
    if (same(pairs, next)) return
    pairs = next
    for (const listener of listeners) guard("replies.listener", listener, undefined)
  }

  guard("replies.changed", () => timeline?.Changed.Connect(() => guard("replies.changed", read, undefined)), undefined)
  session.onChange(read)
  read()
  return {
    questionOf: (replyID) => pairs.get(replyID),
    onChange: (listener) => void listeners.push(listener),
  }
}
